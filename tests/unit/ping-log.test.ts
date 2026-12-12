import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, HEAD } from "@/app/api/ping/route";
import { logPing, resetPingLog } from "@/lib/ops/ping-log";

beforeEach(() => {
  resetPingLog();
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const request = (agent = "cron-job.org") =>
  new Request("http://localhost/api/ping", { headers: { "user-agent": agent } });

describe("ping logging", () => {
  it("logs once, then throttles within a minute", () => {
    expect(logPing("/api/ping", request(), 1_000)).toBe(true);
    expect(logPing("/api/ping", request(), 30_000)).toBe(false);
    expect(logPing("/api/ping", request(), 62_000)).toBe(true);
    expect(console.log).toHaveBeenCalledTimes(2);
  });

  it("logs a timestamp and bounded user agent, never an address", () => {
    const long = "x".repeat(200);
    logPing("/api/ping", new Request("http://localhost/", {
      headers: { "user-agent": long, "x-forwarded-for": "203.0.113.9" },
    }), 5_000);
    const line = String(vi.mocked(console.log).mock.calls[0][0]);
    expect(line).toMatch(/^\[ping\] 1970-01-01T00:00:05.000Z \/api\/ping ua=x{60}$/);
    expect(line).not.toContain("203.0.113.9");
  });
});

describe("GET/HEAD /api/ping", () => {
  it("returns a no-store 200 JSON payload", async () => {
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true, service: "shobai" });
  });

  it("answers HEAD with an empty 200", async () => {
    const response = await HEAD(request());
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });
});
