import { createHash } from "node:crypto";
import { RATE_LIMIT } from "@/lib/config";

type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitState = {
  count: number;
  resetAt: number;
};

type RateLimitStore = {
  increment(key: string, now: number): Promise<RateLimitState>;
};

const buckets = new Map<string, Bucket>();
const memoryStore: RateLimitStore = {
  async increment(key, now) {
    if (buckets.size > 10_000) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      const resetAt = now + RATE_LIMIT.windowMs;
      buckets.set(key, { count: 1, resetAt });
      return { count: 1, resetAt };
    }

    existing.count += 1;
    return { count: existing.count, resetAt: existing.resetAt };
  },
};

const UPSTASH_KEY_PREFIX = "shobai:rate:";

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

function windowStart(now: number): number {
  return Math.floor(now / RATE_LIMIT.windowMs) * RATE_LIMIT.windowMs;
}

function upstashStore(): RateLimitStore | null {
  const url = httpsBaseUrl(process.env.UPSTASH_REDIS_REST_URL);
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  return {
    async increment(key, now) {
      const bucketStart = windowStart(now);
      const bucketKey = `${UPSTASH_KEY_PREFIX}${key}:${bucketStart}`;
      const response = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", bucketKey],
          ["PEXPIRE", bucketKey, RATE_LIMIT.windowMs],
          ["PTTL", bucketKey],
        ]),
        cache: "no-store",
        signal: AbortSignal.timeout(RATE_LIMIT.storeTimeoutMs),
      });

      if (!response.ok) {
        throw new Error(`Rate-limit store returned ${response.status}.`);
      }

      const payload = (await response.json()) as Array<{
        result?: unknown;
        error?: string;
      }>;
      if (payload.some((item) => item.error)) {
        throw new Error("Rate-limit store rejected a command.");
      }

      const count = Number(payload[0]?.result);
      if (!Number.isFinite(count) || count <= 0) {
        throw new Error("Rate-limit store returned an invalid count.");
      }

      return {
        count,
        resetAt: bucketStart + RATE_LIMIT.windowMs,
      };
    },
  };
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type RateLimitOptions = {
  maxRequests?: number;
};

/**
 * In-memory by default. Set UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN to use a shared Redis-compatible store across
 * instances. If that store is unreachable, the limiter falls back to the
 * per-process bucket so the service stays available; that weakens the limit
 * during an outage.
 */
export async function checkRateLimit(
  key: string,
  now = Date.now(),
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const maxRequests = options.maxRequests ?? RATE_LIMIT.maxRequests;
  const store = upstashStore() ?? memoryStore;
  const hashedKey = createHash("sha256").update(key).digest("hex").slice(0, 32);

  let state: RateLimitState;
  try {
    state = await store.increment(hashedKey, now);
  } catch {
    state = await memoryStore.increment(hashedKey, now);
  }

  if (state.count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((state.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: maxRequests - state.count,
    retryAfterSeconds: 0,
  };
}

async function resetSharedRateLimits(): Promise<void> {
  const url = httpsBaseUrl(process.env.UPSTASH_REDIS_REST_URL);
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return;

  let cursor = "0";
  for (let page = 0; page < 50; page += 1) {
    const scanResponse = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify([
        ["SCAN", cursor, "MATCH", `${UPSTASH_KEY_PREFIX}*`, "COUNT", 100],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(RATE_LIMIT.storeTimeoutMs),
    });
    if (!scanResponse.ok) {
      throw new Error(`Rate-limit store returned ${scanResponse.status}.`);
    }

    const payload = (await scanResponse.json()) as Array<{
      result?: unknown;
      error?: string;
    }>;
    const result = payload[0]?.result;
    if (payload[0]?.error || !Array.isArray(result)) {
      throw new Error("Rate-limit store rejected the scan command.");
    }

    const [nextCursor, keys] = result as [string, string[]];
    if (Array.isArray(keys) && keys.length > 0) {
      const deleteResponse = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(keys.map((key) => ["DEL", key])),
        cache: "no-store",
        signal: AbortSignal.timeout(RATE_LIMIT.storeTimeoutMs),
      });
      if (!deleteResponse.ok) {
        throw new Error(`Rate-limit store returned ${deleteResponse.status}.`);
      }
    }

    cursor = String(nextCursor ?? "0");
    if (cursor === "0") break;
  }
}

export type RateLimitResetResult = {
  sharedStore: "cleared" | "not_configured" | "failed";
};

/**
 * Clears local buckets synchronously and, when configured, removes shared
 * buckets from the Upstash store. The returned promise settles after the remote
 * cleanup attempt so an admin can report whether the shared store was actually
 * cleared.
 */
export async function resetRateLimits(): Promise<RateLimitResetResult> {
  buckets.clear();
  const url = httpsBaseUrl(process.env.UPSTASH_REDIS_REST_URL);
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return { sharedStore: "not_configured" };
  try {
    await resetSharedRateLimits();
    return { sharedStore: "cleared" };
  } catch {
    return { sharedStore: "failed" };
  }
}

export function getClientKey(request: Request): string {
  // x-real-ip is typically set by the nearest trusted proxy. For
  // x-forwarded-for, prefer the right-most value because a client can prepend
  // spoofed addresses before a trusted proxy appends the observed address.
  // Deployments must strip untrusted forwarding headers at the edge.
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const values = forwarded
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const observed = values.at(-1);
    if (observed) return observed;
  }
  return "local";
}
