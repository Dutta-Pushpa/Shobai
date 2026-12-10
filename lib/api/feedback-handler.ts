import { randomUUID } from "node:crypto";
import {
  declaredContentLength,
  readBodyWithLimit,
} from "@/lib/api/read-body";
import { REQUEST_ID_HEADER } from "@/lib/config";
import { AppError, toErrorResult } from "@/lib/errors";
import { assertAllowedRequestOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import {
  FEEDBACK_LIMITS,
  feedbackRequestSchema,
  type FeedbackRequest,
} from "@/lib/validation/feedback";

const JSON_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export type FeedbackStorage = "webhook" | "aggregate" | "none";

function errorResponse(error: unknown, requestId: string): Response {
  const mapped = toErrorResult(error, requestId);
  return Response.json(mapped.body, {
    status: mapped.status,
    headers: {
      ...JSON_HEADERS,
      ...mapped.headers,
      [REQUEST_ID_HEADER]: requestId,
    },
  });
}

function httpsBaseUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

/**
 * Per-process counts of kinds, ratings, and areas (never comments). They give
 * the admin summary something to show when no shared store is configured.
 */
const localCounts = {
  kinds: new Map<string, number>(),
  ratings: new Map<string, number>(),
  categories: new Map<string, number>(),
};

function bump(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

export type FeedbackSummary = {
  source: "shared" | "local";
  kinds: Record<string, number>;
  ratings: Record<string, number>;
  categories: Record<string, number>;
};

export function resetLocalFeedbackCounts(): void {
  localCounts.kinds.clear();
  localCounts.ratings.clear();
  localCounts.categories.clear();
}

function pairsToRecord(value: unknown): Record<string, number> {
  const record: Record<string, number> = {};
  if (!Array.isArray(value)) return record;
  for (let index = 0; index + 1 < value.length; index += 2) {
    record[String(value[index])] = Number(value[index + 1]) || 0;
  }
  return record;
}

/** Aggregate counts for the admin view; reads the shared store when present. */
export async function getFeedbackSummary(): Promise<FeedbackSummary> {
  const redisUrl = httpsBaseUrl(process.env.UPSTASH_REDIS_REST_URL);
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    try {
      const response = await fetch(`${redisUrl}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${redisToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify([
          ["HGETALL", "shobai:feedback:kinds"],
          ["HGETALL", "shobai:feedback:ratings"],
          ["HGETALL", "shobai:feedback:categories"],
        ]),
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      if (response.ok) {
        const [kinds, ratings, categories] = (await response.json()) as Array<{
          result?: unknown;
        }>;
        return {
          source: "shared",
          kinds: pairsToRecord(kinds?.result),
          ratings: pairsToRecord(ratings?.result),
          categories: pairsToRecord(categories?.result),
        };
      }
    } catch {
      // Fall back to local counts.
    }
  }
  return {
    source: "local",
    kinds: Object.fromEntries(localCounts.kinds),
    ratings: Object.fromEntries(localCounts.ratings),
    categories: Object.fromEntries(localCounts.categories),
  };
}

async function persistFeedback(
  payload: FeedbackRequest,
  requestId: string,
): Promise<FeedbackStorage> {
  bump(localCounts.kinds, payload.kind);
  bump(localCounts.categories, payload.category);
  if (payload.rating) bump(localCounts.ratings, String(payload.rating));

  const webhookUrl = httpsBaseUrl(process.env.FEEDBACK_WEBHOOK_URL);
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId,
          kind: payload.kind,
          rating: payload.rating,
          category: payload.category,
          environment: payload.environment,
          comment: payload.comment || undefined,
          context: payload.context,
          submittedAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      if (response.ok) return "webhook";
    } catch {
      // Fall through to the aggregate store without failing the user request.
    }
  }

  const redisUrl = httpsBaseUrl(process.env.UPSTASH_REDIS_REST_URL);
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    try {
      const response = await fetch(`${redisUrl}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${redisToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify([
          ["HINCRBY", "shobai:feedback:kinds", payload.kind, 1],
          ["HINCRBY", "shobai:feedback:categories", payload.category, 1],
          ...(payload.rating
            ? [["HINCRBY", "shobai:feedback:ratings", String(payload.rating), 1]]
            : []),
        ]),
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      if (response.ok) {
        const results = (await response.json()) as Array<{
          result?: unknown;
          error?: string;
        }>;
        if (
          Array.isArray(results) &&
          results.length >= 2 &&
          results.every((item) => !item.error)
        ) {
          return "aggregate";
        }
      }
    } catch {
      // Non-fatal; report that nothing was stored without failing the request.
    }
  }

  return "none";
}

export async function handleFeedback(request: Request): Promise<Response> {
  const requestId = randomUUID();

  try {
    assertAllowedRequestOrigin(request);
    const limit = await checkRateLimit(`feedback:${getClientKey(request)}`);
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const mediaType = (request.headers.get("content-type") ?? "")
      .toLowerCase()
      .split(";")[0]
      .trim();
    if (mediaType !== "application/json") {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Send feedback as JSON.",
      });
    }

    if (declaredContentLength(request) > FEEDBACK_LIMITS.maxBodyBytes) {
      throw new AppError("INVALID_REQUEST", {
        nextStep: `Keep feedback comments under ${FEEDBACK_LIMITS.maxCommentChars} characters.`,
      });
    }

    const rawBytes = await readBodyWithLimit(
      request,
      FEEDBACK_LIMITS.maxBodyBytes,
      "INVALID_REQUEST",
    );
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(new TextDecoder("utf-8").decode(rawBytes));
    } catch {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Check your feedback JSON fields and try again.",
      });
    }

    const parsed = feedbackRequestSchema.safeParse(rawJson);
    if (!parsed.success) {
      throw new AppError("INVALID_REQUEST", {
        nextStep: `Choose a rating from 1 to 5 for ratings, describe the issue or idea for reports, and keep notes under ${FEEDBACK_LIMITS.maxCommentChars} characters.`,
      });
    }

    const stored = await persistFeedback(parsed.data, requestId);

    return Response.json(
      {
        ok: true,
        requestId,
        stored,
      },
      {
        status: 200,
        headers: {
          ...JSON_HEADERS,
          [REQUEST_ID_HEADER]: requestId,
        },
      },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
