import { afterEach, describe, expect, it, vi } from "vitest";
import { STT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import { getConfiguredTranscriptionProvider } from "@/lib/stt/groq";
import type { TranscriptionProvider } from "@/types/speech";

const audio = new Blob([new ArrayBuffer(16)], { type: "audio/wav" });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Groq transcription provider", () => {
  it("returns null when the API key is missing", () => {
    vi.stubEnv("GROQ_API_KEY", "");
    expect(getConfiguredTranscriptionProvider()).toBeNull();
  });

  it("does not call fetch when not configured", () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(getConfiguredTranscriptionProvider()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("transcribes audio with segments and timestamps", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          text: "এগুলোই তার আন্তর্জাতিক ক্রিকেটের সর্বশেষ খেলা ছিল।",
          language: "bn",
          duration: 5.7,
          segments: [
            { start: 0.0, end: 2.9, text: "এগুলোই তার" },
            { start: 2.9, end: 5.7, text: "আন্তর্জাতিক ক্রিকেটের সর্বশেষ খেলা ছিল।" },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = getConfiguredTranscriptionProvider();
    expect(provider).not.toBeNull();
    const result = await (provider as TranscriptionProvider).transcribe({
      audio,
      duration: 5.7,
      language: "bn",
    });

    expect(result.text).toContain("এগুলোই তার");
    expect(result.language).toBe("bn");
    expect(result.device).toBe("groq");
    expect(result.model).toBe(STT_LIMITS.groqModel);
    expect(result.chunks.length).toBe(2);
    expect(result.chunks[0].timestamp).toEqual([0.0, 2.9]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
    expect((init.headers as Record<string, string>).authorization).toBe(
      "Bearer test-secret",
    );
    const formData = init.body as FormData;
    expect(formData.get("model")).toBe(STT_LIMITS.groqModel);
    expect(formData.get("language")).toBe("bn");
    expect(formData.get("response_format")).toBe("verbose_json");
    const file = formData.get("file") as Blob;
    expect(file.type).toBe("audio/wav");
  });

  it("omits the language field when language is und", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ text: "Hello world.", language: "en", duration: 3 }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = getConfiguredTranscriptionProvider();
    await (provider as TranscriptionProvider).transcribe({
      audio,
      duration: 3,
      language: "und",
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const formData = init.body as FormData;
    expect(formData.get("language")).toBeNull();
  });

  it("falls back to a single chunk when no segments are returned", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ text: "Hello world.", language: "en", duration: 3 }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = getConfiguredTranscriptionProvider();
    const result = await (provider as TranscriptionProvider).transcribe({
      audio,
      duration: 3,
      language: "en",
    });

    expect(result.chunks.length).toBe(1);
    expect(result.chunks[0].timestamp).toEqual([0, 3]);
    expect(result.chunks[0].text).toBe("Hello world.");
  });

  it("maps a provider error to TRANSCRIPTION_PROVIDER_ERROR", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("provider detail", { status: 500 })),
    );

    const provider = getConfiguredTranscriptionProvider();
    await expect(
      (provider as TranscriptionProvider).transcribe({
        audio,
        duration: 3,
        language: "en",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("maps a network failure to TRANSCRIPTION_TIMEOUT", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("network down");
    }));

    const provider = getConfiguredTranscriptionProvider();
    await expect(
      (provider as TranscriptionProvider).transcribe({
        audio,
        duration: 3,
        language: "en",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
