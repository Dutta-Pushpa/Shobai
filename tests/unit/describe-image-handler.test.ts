import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleDescribeImage } from "@/lib/api/describe-image-handler";

const png = readFileSync("tests/fixtures/english.png");
const pngBytes = new Uint8Array(png);

function imageRequest(origin: string | null, bytes = pngBytes): Request {
  const formData = new FormData();
  formData.set("file", new Blob([bytes], { type: "image/png" }), "diagram.png");
  formData.set("language", "bn");
  formData.set("context", "cell diagram");
  return new Request("http://localhost/api/describe-image", {
    method: "POST",
    ...(origin !== null ? { headers: { origin } } : {}),
    body: formData,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("describe-image handler", () => {
  it("rejects a forbidden origin before calling the provider", async () => {
    vi.stubEnv("AI_API_URL", "https://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_VISION_MODEL", "vision-model");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleDescribeImage(imageRequest("https://evil.example"));
    expect(response.status).toBe(403);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("FORBIDDEN_ORIGIN");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns not configured when no vision model is set", async () => {
    vi.stubEnv("AI_API_URL", "https://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_VISION_MODEL", "");

    const response = await handleDescribeImage(imageRequest(null));
    expect(response.status).toBe(503);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("VISION_NOT_CONFIGURED");
  });

  it("rejects a PDF attachment", async () => {
    vi.stubEnv("AI_API_URL", "https://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_VISION_MODEL", "vision-model");
    const pdf = new TextEncoder().encode("%PDF-1.4\nnot really a pdf");
    const formData = new FormData();
    formData.set("file", new Blob([pdf], { type: "application/pdf" }), "test.pdf");
    formData.set("language", "bn");
    const response = await handleDescribeImage(
      new Request("http://localhost/api/describe-image", {
        method: "POST",
        body: formData,
      }),
    );
    expect(response.status).toBe(415);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.error.code).toBe("UNSUPPORTED_FILE_TYPE");
  });

  it("returns a validated description", async () => {
    vi.stubEnv("AI_API_URL", "https://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_VISION_MODEL", "vision-model");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    summary: "একটি কোষের চিত্র।",
                    details: ["কেন্দ্রে নিউক্লিয়াস আছে।"],
                    equations: [],
                    labels: ["nucleus"],
                    uncertainties: [],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const response = await handleDescribeImage(imageRequest(null));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      description: { summary: string; details: string[] };
      model: string;
    };
    expect(body.ok).toBe(true);
    expect(body.description.summary).toBe("একটি কোষের চিত্র।");
    expect(body.description.details).toEqual(["কেন্দ্রে নিউক্লিয়াস আছে।"]);
    expect(body.model).toBe("vision-model");
  });

  it("rejects an invalid provider shape without leaking details", async () => {
    vi.stubEnv("AI_API_URL", "https://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_VISION_MODEL", "vision-model");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"summary":"","details":[]}' } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const response = await handleDescribeImage(imageRequest(null));
    expect(response.status).toBe(502);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.error.code).toBe("VISION_FAILED");
  });
});
