import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleExtract } from "@/lib/api/extract-handler";
import { resetRateLimits } from "@/lib/security/rate-limit";
import type { ExtractFailure } from "@/types/api";

const ENDPOINT = "http://localhost/api/extract";
const ENV_KEYS = ["AI_API_URL", "AI_API_KEY", "AI_MODEL"] as const;
let savedEnv: Record<string, string | undefined> = {};

/** Captures the prompt sent to the (stubbed) provider. */
function stubProvider(): { prompts: string[] } {
  const captured = { prompts: [] as string[] };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as {
        messages: Array<{ content: string }>;
      };
      captured.prompts.push(body.messages.map((message) => message.content).join("\n"));
      return Response.json({
        choices: [{ message: { content: JSON.stringify({ sections: [] }) } }],
      });
    }),
  );
  return captured;
}

beforeEach(() => {
  resetRateLimits();
  savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  process.env.AI_API_URL = "https://ai.example.test/v1/chat/completions";
  process.env.AI_API_KEY = "test-key";
  process.env.AI_MODEL = "test-model";
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

function postText(extra: Record<string, unknown>): Promise<Response> {
  return handleExtract(
    new Request(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "text",
        text: "Drink 2 litres of water each day. Do not skip meals.",
        language: "en",
        adapt: true,
        ...extra,
      }),
    }),
  );
}

describe("AI reading level on /api/extract", () => {
  it("sends the very-simple rules when requested", async () => {
    const captured = stubProvider();
    const response = await postText({ readingLevel: "very-simple" });
    expect(response.status).toBe(200);
    expect(captured.prompts.join("\n")).toContain("Reading level: very simple");
  });

  it("defaults to the simple level", async () => {
    const captured = stubProvider();
    await postText({});
    expect(captured.prompts.join("\n")).toContain("Reading level: simple");
  });

  it("rejects an unknown reading level", async () => {
    const response = await postText({ readingLevel: "expert" });
    const payload = (await response.json()) as ExtractFailure;
    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("INVALID_REQUEST");
  });

  it("accepts the level in a multipart upload", async () => {
    const captured = stubProvider();
    const bytes = readFileSync(path.join(process.cwd(), "tests", "fixtures", "text.pdf"));
    const form = new FormData();
    form.set("file", new File([new Uint8Array(bytes)], "text.pdf", { type: "application/pdf" }));
    form.set("language", "en");
    form.set("adapt", "true");
    form.set("readingLevel", "very-simple");
    const response = await handleExtract(new Request(ENDPOINT, { method: "POST", body: form }));
    expect(response.status).toBe(200);
    expect(captured.prompts.join("\n")).toContain("Reading level: very simple");
  });

  it("rejects an unknown multipart reading level", async () => {
    const form = new FormData();
    form.set("file", new File(["x"], "note.txt", { type: "text/plain" }));
    form.set("language", "en");
    form.set("readingLevel", "expert");
    const response = await handleExtract(new Request(ENDPOINT, { method: "POST", body: form }));
    const payload = (await response.json()) as ExtractFailure;
    expect(payload.error.code).toBe("INVALID_REQUEST");
  });
});
