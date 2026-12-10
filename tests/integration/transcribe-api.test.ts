import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/transcribe/route";
import { resetRateLimits } from "@/lib/security/rate-limit";

const ENDPOINT = "http://localhost/api/transcribe";

function wav(seconds: number): Uint8Array<ArrayBuffer> {
  const rate = 16_000;
  const dataSize = Math.round(seconds * rate) * 2;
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
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, dataSize, true);
  return new Uint8Array(buffer);
}

function post(form: FormData, headers: Record<string, string> = {}): Promise<Response> {
  return POST(new Request(ENDPOINT, { method: "POST", headers, body: form }));
}

function audioForm(bytes: Uint8Array<ArrayBuffer> = wav(0.5), language = "bn"): FormData {
  const form = new FormData();
  form.set("file", new Blob([bytes], { type: "audio/wav" }), "clip.wav");
  form.set("language", language);
  return form;
}

beforeEach(() => {
  resetRateLimits();
  vi.stubEnv("GROQ_API_KEY", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/transcribe", () => {
  it("reports capability without exposing the key", async () => {
    vi.stubEnv("GROQ_API_KEY", "gsk_secret_value");
    const response = await GET();
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain('"configured":true');
    expect(text).not.toContain("gsk_secret_value");
  });

  it("returns 503 when no provider is configured", async () => {
    const response = await post(audioForm());
    expect(response.status).toBe(503);
  });

  it("rejects cross-site requests before reading audio", async () => {
    vi.stubEnv("GROQ_API_KEY", "k");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await post(audioForm(), { origin: "https://evil.example" });
    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects oversized declared bodies with 413", async () => {
    vi.stubEnv("GROQ_API_KEY", "k");
    const response = await POST(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "multipart/form-data; boundary=x",
          "content-length": String(40 * 1024 * 1024),
        },
        body: "--x--",
      }),
    );
    expect(response.status).toBe(413);
  });

  it("transcribes a valid clip end to end with a mocked provider", async () => {
    vi.stubEnv("GROQ_API_KEY", "k");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          text: "এগুলোই তার শেষ খেলা ছিল।",
          language: "bengali",
          duration: 0.5,
          segments: [{ start: 0, end: 0.5, text: "এগুলোই তার শেষ খেলা ছিল।" }],
        }),
      ),
    );
    const response = await post(audioForm());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = (await response.json()) as { ok: boolean; result: { text: string } };
    expect(body.ok).toBe(true);
    expect(body.result.text).toContain("খেলা");
  });
});
