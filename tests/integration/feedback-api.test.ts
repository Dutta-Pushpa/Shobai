import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleFeedback } from "@/lib/api/feedback-handler";
import { RATE_LIMIT } from "@/lib/config";
import { resetRateLimits } from "@/lib/security/rate-limit";

const ENDPOINT = "http://localhost:3000/api/feedback";

function feedbackRequest(comment = "Readable Bangla font and helpful references.") {
  return new Request(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      rating: 5,
      category: "reading-clarity",
      comment,
      context: {
        surface: "reader",
        mode: "reading",
        language: "bn",
        sourceKind: "text",
        extractionStatus: "complete",
        adaptationStatus: "disabled",
      },
    }),
  });
}

describe("POST /api/feedback", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetRateLimits();
  });

  it("acknowledges valid feedback without claiming storage when no store is configured", async () => {
    const response = await handleFeedback(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rating: 5,
          category: "reading-clarity",
          comment: "Readable Bangla font and helpful source references.",
          context: {
            surface: "reader",
            mode: "reading",
            language: "bn",
            sourceKind: "text",
            extractionStatus: "complete",
            adaptationStatus: "disabled",
          },
        }),
      }),
    );

    const payload = (await response.json()) as {
      ok: boolean;
      requestId: string;
      stored: string;
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.requestId).toBeTruthy();
    expect(payload.stored).toBe("none");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-request-id")).toBe(payload.requestId);
  });

  it("sends the full feedback payload when an HTTPS webhook is configured", async () => {
    vi.stubEnv("FEEDBACK_WEBHOOK_URL", "https://feedback.example/hook");
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleFeedback(
      feedbackRequest("The source labels helped me check the AI text."),
    );
    const payload = (await response.json()) as { stored: string };

    expect(payload.stored).toBe("webhook");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://feedback.example/hook");
    const body = JSON.parse(String(init.body)) as { comment?: string };
    expect(body.comment).toBe(
      "The source labels helped me check the AI text.",
    );
  });

  it("reports aggregate-only storage instead of claiming the note was kept", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    const fetchMock = vi.fn(async (_input: string, init?: RequestInit) => {
      const body = String(init?.body ?? "");
      if (body.includes('"INCR"')) {
        return Response.json([
          { result: 1 },
          { result: 1 },
          { result: RATE_LIMIT.windowMs },
        ]);
      }
      if (body.includes("HINCRBY")) {
        return Response.json([{ result: 1 }, { result: 1 }]);
      }
      return new Response("unexpected", { status: 500 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const note = "This sentence should not be stored by the aggregate path.";
    const response = await handleFeedback(feedbackRequest(note));
    const payload = (await response.json()) as { stored: string };

    expect(payload.stored).toBe("aggregate");
    const aggregateCall = fetchMock.mock.calls.find(([, init]) =>
      String(init?.body ?? "").includes("HINCRBY"),
    );
    expect(aggregateCall).toBeTruthy();
    expect(String(aggregateCall?.[1]?.body)).not.toContain(note);
  });

  it("does not claim storage when the shared aggregate store rejects a command", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: string, init?: RequestInit) => {
        const body = String(init?.body ?? "");
        if (body.includes('"INCR"')) {
          return Response.json([
            { result: 1 },
            { result: 1 },
            { result: RATE_LIMIT.windowMs },
          ]);
        }
        return Response.json([{ result: 1 }, { error: "write rejected" }]);
      }),
    );

    const response = await handleFeedback(feedbackRequest());
    const payload = (await response.json()) as { stored: string };
    expect(payload.stored).toBe("none");
  });

  it("rejects cross-site browser origins", async () => {
    const response = await handleFeedback(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({
          rating: 4,
          category: "general",
          context: { surface: "privacy" },
        }),
      }),
    );

    const payload = (await response.json()) as {
      ok: false;
      error: { code: string };
    };
    expect(response.status).toBe(403);
    expect(payload.error.code).toBe("FORBIDDEN_ORIGIN");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("rejects unknown fields and invalid ratings", async () => {
    const response = await handleFeedback(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rating: 5,
          category: "general",
          email: "user@example.com",
          context: { surface: "privacy" },
        }),
      }),
    );

    const payload = (await response.json()) as {
      ok: false;
      error: { code: string };
    };
    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("INVALID_REQUEST");
  });
});
