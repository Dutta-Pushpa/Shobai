import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMIT } from "@/lib/config";
import {
  checkRateLimit,
  resetRateLimits,
} from "@/lib/security/rate-limit";

beforeEach(() => {
  resetRateLimits();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  resetRateLimits();
});

describe("checkRateLimit", () => {
  it("allows requests up to the limit and then blocks", async () => {
    for (let index = 0; index < RATE_LIMIT.maxRequests; index += 1) {
      expect((await checkRateLimit("client-a", 1_000)).allowed).toBe(true);
    }

    const blocked = await checkRateLimit("client-a", 1_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("starts a new window after the reset time", async () => {
    for (let index = 0; index < RATE_LIMIT.maxRequests; index += 1) {
      await checkRateLimit("client-b", 1_000);
    }
    expect((await checkRateLimit("client-b", 1_000)).allowed).toBe(false);
    expect(
      (await checkRateLimit("client-b", 1_000 + RATE_LIMIT.windowMs)).allowed,
    ).toBe(true);
  });

  it("keeps separate buckets per client", async () => {
    for (let index = 0; index < RATE_LIMIT.maxRequests; index += 1) {
      await checkRateLimit("client-c", 1_000);
    }

    expect((await checkRateLimit("client-c", 1_000)).allowed).toBe(false);
    expect((await checkRateLimit("client-d", 1_000)).allowed).toBe(true);
  });

  it("uses the shared store when it is configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify([
          { result: 1 },
          { result: 1 },
          { result: RATE_LIMIT.windowMs },
        ]),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkRateLimit("shared-client", 1_000);

    expect(result.allowed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as Array<Array<string | number>>;
    expect(body[0][0]).toBe("INCR");
    expect(body[0][1]).toMatch(/^shobai:rate:[a-f0-9]{32}$/);
  });

  it("falls back to the in-memory store when the shared store fails", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("store unavailable");
      }),
    );

    const result = await checkRateLimit("fallback-client", 1_000);

    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(RATE_LIMIT.maxRequests - 1);
  });
});
