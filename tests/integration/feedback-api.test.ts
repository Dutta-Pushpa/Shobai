import { beforeEach, describe, expect, it } from "vitest";
import { handleFeedback } from "@/lib/api/feedback-handler";
import { resetRateLimits } from "@/lib/security/rate-limit";

const ENDPOINT = "http://localhost:3000/api/feedback";

describe("POST /api/feedback", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("records valid non-identifying feedback with no-store headers", async () => {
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
    expect(payload.stored).toBe("acknowledged");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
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
