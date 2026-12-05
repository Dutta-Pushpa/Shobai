import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleSpeech,
  handleSpeechStatus,
} from "@/lib/api/speech-handler";
import { TTS_LIMITS } from "@/lib/config";
import { resetRateLimits } from "@/lib/security/rate-limit";
import type { ErrorPayload } from "@/lib/errors";
import type { SpeechStatusSuccess } from "@/types/speech";

const ENDPOINT = "http://localhost/api/speech";

function postSpeech(body: unknown): Promise<Response> {
  return handleSpeech(
    new Request(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetRateLimits();
  vi.stubEnv("TTS_PROVIDER", "");
  vi.stubEnv("TTS_API_KEY", "");
  vi.stubEnv("TTS_REGION", "");
  vi.stubEnv("TTS_ENDPOINT", "");
  vi.stubEnv("TTS_VOICE_BN", "");
  vi.stubEnv("TTS_VOICE_EN", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/speech", () => {
  it("reports server speech as not configured without exposing secrets", async () => {
    const response = await handleSpeechStatus();
    const payload = (await response.json()) as SpeechStatusSuccess;

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(payload.speech).toEqual({ configured: false });
  });

  it("returns a clear error when speech is requested without a provider", async () => {
    const response = await postSpeech({
      language: "bn",
      text: "সবাই একসাথে শিখতে পারে।",
    });
    const payload = (await response.json()) as ErrorPayload;

    expect(response.status).toBe(503);
    expect(payload.error.code).toBe("SPEECH_NOT_CONFIGURED");
    expect(payload.error.nextStep).toContain("transcript");
  });

  it("rejects malformed and oversized speech requests", async () => {
    const malformed = await handleSpeech(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not json",
      }),
    );
    const malformedPayload = (await malformed.json()) as ErrorPayload;
    expect(malformed.status).toBe(400);
    expect(malformedPayload.error.code).toBe("INVALID_REQUEST");

    const oversized = await postSpeech({
      language: "en",
      text: "a".repeat(TTS_LIMITS.maxChars + 1),
    });
    const oversizedPayload = (await oversized.json()) as ErrorPayload;
    expect(oversized.status).toBe(413);
    expect(oversizedPayload.error.code).toBe("SPEECH_TOO_LARGE");

    const oversizedBody = await handleSpeech(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: "en",
          text: "a".repeat(TTS_LIMITS.maxBodyBytes),
        }),
      }),
    );
    const oversizedBodyPayload = (await oversizedBody.json()) as ErrorPayload;
    expect(oversizedBody.status).toBe(413);
    expect(oversizedBodyPayload.error.code).toBe("SPEECH_TOO_LARGE");
  });

  it("rejects a cross-site browser origin before using the provider", async () => {
    const response = await handleSpeech(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({ language: "en", text: "Hello." }),
      }),
    );
    const payload = (await response.json()) as ErrorPayload;

    expect(response.status).toBe(403);
    expect(payload.error.code).toBe("FORBIDDEN_ORIGIN");
  });

  it("returns generated audio with bounded response headers", async () => {
    vi.stubEnv("TTS_PROVIDER", "azure");
    vi.stubEnv("TTS_API_KEY", "test-secret");
    vi.stubEnv("TTS_REGION", "eastus");
    vi.stubEnv("TTS_ENDPOINT", "https://tts.example/v1");
    const fetchMock = vi.fn(async () =>
      new Response(new Uint8Array([7, 8, 9]), {
        status: 200,
        headers: { "content-type": "audio/mpeg" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const status = await handleSpeechStatus();
    const statusPayload = (await status.json()) as SpeechStatusSuccess;
    expect(statusPayload.speech).toMatchObject({
      configured: true,
      provider: "azure",
      voices: {
        bn: "bn-BD-NabanitaNeural",
        en: "en-US-JennyNeural",
      },
    });

    const response = await postSpeech({
      language: "en",
      text: "Keep the number 42.",
      sectionId: "section-1",
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    expect(response.headers.get("content-length")).toBe("3");
    expect(response.headers.get("x-speech-provider")).toBe("azure");
    expect(response.headers.get("x-speech-voice")).toBe("en-US-JennyNeural");
    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([
      7, 8, 9,
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps a provider failure to a source-preserving error", async () => {
    vi.stubEnv("TTS_PROVIDER", "azure");
    vi.stubEnv("TTS_API_KEY", "test-secret");
    vi.stubEnv("TTS_REGION", "eastus");
    vi.stubEnv("TTS_ENDPOINT", "https://tts.example/v1");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("provider detail", { status: 500 })),
    );

    const response = await postSpeech({
      language: "en",
      text: "The transcript stays available.",
    });
    const payload = (await response.json()) as ErrorPayload;

    expect(response.status).toBe(502);
    expect(payload.error.code).toBe("SPEECH_FAILED");
    expect(payload.error.nextStep).toContain("transcript");
    expect(JSON.stringify(payload)).not.toContain("provider detail");
  });
});
