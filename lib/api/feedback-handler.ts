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

function errorResponse(error: unknown, requestId: string): Response {
  const mapped = toErrorResult(error, requestId);
  return Response.json(mapped.body, {
    status: mapped.status,
    headers: mapped.headers,
  });
}

async function persistFeedbackAggregate(
  payload: FeedbackRequest,
  requestId: string,
): Promise<"redis" | "webhook" | "acknowledged"> {
  const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const parsed = new URL(webhookUrl);
      if (parsed.protocol === "https:") {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            requestId,
            rating: payload.rating,
            category: payload.category,
            comment: payload.comment || undefined,
            context: payload.context,
            submittedAt: new Date().toISOString(),
          }),
          signal: AbortSignal.timeout(5_000),
          cache: "no-store",
        });
        if (response.ok) return "webhook";
      }
    } catch {
      // Fall through to aggregate store or acknowledgement without failing UX.
    }
  }

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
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
          ["HINCRBY", "shobai:feedback:ratings", String(payload.rating), 1],
          ["HINCRBY", "shobai:feedback:categories", payload.category, 1],
        ]),
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      if (response.ok) return "redis";
    } catch {
      // Non-fatal; return acknowledged without failing the user request.
    }
  }

  return "acknowledged";
}

export async function handleFeedback(request: Request): Promise<Response> {
  const requestId = randomUUID();

  try {
    assertAllowedRequestOrigin(request);
    const limit = await checkRateLimit(getClientKey(request));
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
        nextStep: `Choose a rating from 1 to 5 and keep notes under ${FEEDBACK_LIMITS.maxCommentChars} characters.`,
      });
    }

    const stored = await persistFeedbackAggregate(parsed.data, requestId);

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
