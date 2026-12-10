import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTranscribe } from "@/lib/api/transcribe-handler";

/** Builds a minimal valid 16 kHz mono 16-bit PCM WAV of the given length. */
function wavBytes(seconds: number): Uint8Array<ArrayBuffer> {
  const sampleRate = 16_000;
  const dataSize = Math.round(seconds * sampleRate) * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, dataSize, true);
  return new Uint8Array(buffer);
}

const audioBlob = new Blob([wavBytes(0.5)], { type: "audio/wav" });

function buildRequest(origin: string | null, language = "bn"): Request {
  const formData = new FormData();
  formData.set("file", audioBlob, "test.wav");
  formData.set("language", language);
  formData.set("duration", "5");
  return new Request("http://localhost/api/transcribe", {
    method: "POST",
    ...(origin !== null ? { headers: { origin } } : {}),
    body: formData,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("transcribe handler", () => {
  it("rejects a forbidden origin", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const response = await handleTranscribe(buildRequest("https://evil.example"));
    expect(response.status).toBe(403);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("FORBIDDEN_ORIGIN");
  });

  it("returns not configured when Groq is missing", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const response = await handleTranscribe(buildRequest(null));
    expect(response.status).toBe(503);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("TRANSCRIPTION_NOT_CONFIGURED");
  });

  it("transcribes audio via Groq", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          text: "নমস্কার বিশ্ব।",
          language: "bn",
          duration: 5,
          segments: [{ start: 0, end: 2.5, text: "নমস্কার" }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleTranscribe(buildRequest(null, "bn"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      result: { text: string; device: string; model: string };
    };
    expect(body.ok).toBe(true);
    expect(body.result.text).toBe("নমস্কার বিশ্ব।");
    expect(body.result.device).toBe("groq");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
  });

  it("rejects an unsupported audio file type", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const formData = new FormData();
    formData.set("file", new Blob(["text"], { type: "text/plain" }), "test.txt");
    formData.set("language", "bn");
    const request = new Request("http://localhost/api/transcribe", {
      method: "POST",
      body: formData,
    });
    const response = await handleTranscribe(request);
    expect(response.status).toBe(415);
    const body = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("UNSUPPORTED_FILE_TYPE");
  });

  it("rejects a file whose bytes are not audio even with an audio MIME type", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const formData = new FormData();
    formData.set(
      "file",
      new Blob(["%PDF-1.7 not really audio at all"], { type: "audio/mpeg" }),
      "fake.mp3",
    );
    formData.set("language", "en");
    const response = await handleTranscribe(
      new Request("http://localhost/api/transcribe", { method: "POST", body: formData }),
    );
    expect(response.status).toBe(415);
  });

  it("rejects a WAV longer than the duration limit using its header", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-secret");
    const bytes = wavBytes(0.1);
    // Claim 11 minutes of audio in the data chunk header.
    new DataView(bytes.buffer).setUint32(40, 11 * 60 * 32_000, true);
    const formData = new FormData();
    formData.set("file", new Blob([bytes], { type: "audio/wav" }), "long.wav");
    formData.set("language", "en");
    formData.set("duration", "1");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await handleTranscribe(
      new Request("http://localhost/api/transcribe", { method: "POST", body: formData }),
    );
    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses a tighter rate limit than extraction", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const headers = { "x-forwarded-for": "203.0.113.77" };
    let last = 0;
    for (let i = 0; i < 11; i += 1) {
      const formData = new FormData();
      formData.set("file", audioBlob, "test.wav");
      formData.set("language", "en");
      const response = await handleTranscribe(
        new Request("http://localhost/api/transcribe", {
          method: "POST",
          headers,
          body: formData,
        }),
      );
      last = response.status;
    }
    expect(last).toBe(429);
  });
});
