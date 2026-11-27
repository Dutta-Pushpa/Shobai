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

function upstashStore(): RateLimitStore | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  return {
    async increment(key, now) {
      const response = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", `${UPSTASH_KEY_PREFIX}${key}`],
          ["PEXPIRE", `${UPSTASH_KEY_PREFIX}${key}`, RATE_LIMIT.windowMs, "NX"],
          ["PTTL", `${UPSTASH_KEY_PREFIX}${key}`],
        ]),
        cache: "no-store",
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
      const ttl = Number(payload[2]?.result);
      if (!Number.isFinite(count) || count <= 0) {
        throw new Error("Rate-limit store returned an invalid count.");
      }

      return {
        count,
        resetAt: now + (Number.isFinite(ttl) && ttl > 0 ? ttl : RATE_LIMIT.windowMs),
      };
    },
  };
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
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
): Promise<RateLimitResult> {
  const store = upstashStore() ?? memoryStore;
  const hashedKey = createHash("sha256").update(key).digest("hex").slice(0, 32);

  let state: RateLimitState;
  try {
    state = await store.increment(hashedKey, now);
  } catch {
    state = await memoryStore.increment(hashedKey, now);
  }

  if (state.count > RATE_LIMIT.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((state.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: RATE_LIMIT.maxRequests - state.count,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimits(): void {
  buckets.clear();
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}
