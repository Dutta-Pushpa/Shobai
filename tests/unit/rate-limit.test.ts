import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMIT } from "@/lib/config";
import {
  checkRateLimit,
  getClientKey,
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

  it("supports a separate higher limit for speech requests", async () => {
    for (let index = 0; index < RATE_LIMIT.speechMaxRequests; index += 1) {
      expect(
        (
          await checkRateLimit("speech-client", 1_000, {
            maxRequests: RATE_LIMIT.speechMaxRequests,
          })
        ).allowed,
      ).toBe(true);
    }

    const blocked = await checkRateLimit("speech-client", 1_000, {
      maxRequests: RATE_LIMIT.speechMaxRequests,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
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
    expect(body[0][1]).toMatch(/^shobai:rate:[a-f0-9]{32}:0$/);
  });

  it("uses a fixed window key so blocked requests cannot extend the lockout", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    const fetchMock = vi.fn(async (_input: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Array<Array<string | number>>;
      const currentKey = String(body[0][1]);
      return Response.json([
        { result: currentKey.endsWith(":0") ? RATE_LIMIT.maxRequests + 1 : 1 },
        { result: 1 },
        { result: RATE_LIMIT.windowMs },
      ]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await checkRateLimit("fixed-window-client", 1_000);
    const retry = await checkRateLimit("fixed-window-client", 2_000);
    const nextWindow = await checkRateLimit(
      "fixed-window-client",
      1_000 + RATE_LIMIT.windowMs,
    );

    expect(first.allowed).toBe(false);
    expect(retry.allowed).toBe(false);
    expect(retry.retryAfterSeconds).toBeLessThan(first.retryAfterSeconds);
    expect(nextWindow.allowed).toBe(true);
    const lastBody = JSON.parse(
      String((fetchMock.mock.calls.at(-1)?.[1] as RequestInit).body),
    ) as Array<Array<string | number>>;
    expect(lastBody[0][1]).toMatch(/:600000$/);
  });

  it("prefers x-real-ip and uses the proxy-appended X-Forwarded-For value", () => {
    const realIpRequest = new Request("http://localhost", {
      headers: {
        "x-real-ip": "203.0.113.10",
        "x-forwarded-for": "198.51.100.1, 203.0.113.10",
      },
    });
    expect(getClientKey(realIpRequest)).toBe("203.0.113.10");

    const forwardedRequest = new Request("http://localhost", {
      headers: {
        "x-forwarded-for": "198.51.100.1, 203.0.113.10",
      },
    });
    expect(getClientKey(forwardedRequest)).toBe("203.0.113.10");
  });

  it("does not send credentials to a non-HTTPS shared store", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "http://example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    const fetchMock = vi.fn(async () => new Response("unexpected"));
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkRateLimit("http-store-client", 1_000);

    expect(result.allowed).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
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

  it("scans and deletes shared buckets when rate limits are reset", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    const fetchMock = vi.fn(async (_input: string, init?: RequestInit) => {
      const commands = JSON.parse(String(init?.body)) as Array<
        Array<string | number>
      >;
      if (commands[0][0] === "SCAN") {
        return Response.json([
          { result: ["0", ["shobai:rate:a:0", "shobai:rate:b:0"]] },
        ]);
      }
      if (commands[0][0] === "DEL") {
        return Response.json(commands.map(() => ({ result: 1 })));
      }
      throw new Error("unexpected command");
    });
    vi.stubGlobal("fetch", fetchMock);

    await resetRateLimits();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const deleteBody = JSON.parse(
      String((fetchMock.mock.calls[1]?.[1] as RequestInit).body),
    ) as Array<Array<string>>;
    expect(deleteBody).toEqual([
      ["DEL", "shobai:rate:a:0"],
      ["DEL", "shobai:rate:b:0"],
    ]);
  });
});
