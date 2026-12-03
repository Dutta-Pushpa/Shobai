import { afterEach, describe, expect, it, vi } from "vitest";
import { TTS_LIMITS } from "@/lib/config";
import { getConfiguredSpeechProvider } from "@/lib/tts/azure";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Azure speech provider", () => {
  it("returns null when speech is not configured", () => {
    vi.stubEnv("TTS_PROVIDER", "");
    vi.stubEnv("TTS_API_KEY", "");
    vi.stubEnv("TTS_REGION", "");
    expect(getConfiguredSpeechProvider()).toBeNull();
  });

  it("rejects a non-HTTPS custom endpoint", () => {
    vi.stubEnv("TTS_PROVIDER", "azure");
    vi.stubEnv("TTS_API_KEY", "test-secret");
    vi.stubEnv("TTS_REGION", "eastus");
    vi.stubEnv("TTS_ENDPOINT", "http://localhost/tts");
    expect(getConfiguredSpeechProvider()).toBeNull();

    vi.stubEnv("TTS_ENDPOINT", "https://tts.example/v1");
    vi.stubEnv("TTS_REGION", "eastus/evil");
    expect(getConfiguredSpeechProvider()).toBeNull();
  });

  it("sends escaped SSML with the configured Bangla voice", async () => {
    vi.stubEnv("TTS_PROVIDER", "azure");
    vi.stubEnv("TTS_API_KEY", "test-secret");
    vi.stubEnv("TTS_REGION", "eastus");
    vi.stubEnv("TTS_ENDPOINT", "https://tts.example/v1");
    vi.stubEnv("TTS_VOICE_BN", "bn-BD-PradeepNeural");
    const fetchMock = vi.fn(async () =>
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "audio/mpeg" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = getConfiguredSpeechProvider();
    expect(provider).not.toBeNull();
    expect(provider?.voices.bn).toBe("bn-BD-PradeepNeural");

    const result = await provider?.synthesize({
      language: "bn",
      text: "সংখ্যা 42 <গুরুত্বপূর্ণ> & আরও",
    });

    expect(result?.contentType).toBe("audio/mpeg");
    expect(Array.from(result?.audio ?? [])).toEqual([1, 2, 3]);
    expect(result?.voice).toBe("bn-BD-PradeepNeural");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://tts.example/v1");
    expect((init.headers as Record<string, string>)["Ocp-Apim-Subscription-Key"]).toBe(
      "test-secret",
    );
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe(
      "application/ssml+xml",
    );
    expect(String(init.body)).toContain('xml:lang="bn-BD"');
    expect(String(init.body)).toContain("bn-BD-PradeepNeural");
    expect(String(init.body)).toContain("সংখ্যা 42 &lt;গুরুত্বপূর্ণ&gt; &amp; আরও");
  });

  it("rejects failed and empty provider responses", async () => {
    vi.stubEnv("TTS_PROVIDER", "azure");
    vi.stubEnv("TTS_API_KEY", "test-secret");
    vi.stubEnv("TTS_REGION", "eastus");
    vi.stubEnv("TTS_ENDPOINT", "https://tts.example/v1");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("provider detail", { status: 500 })),
    );
    await expect(
      getConfiguredSpeechProvider()?.synthesize({
        language: "en",
        text: "Hello.",
      }),
    ).rejects.toThrow("Speech provider returned HTTP 500.");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(new Uint8Array(), {
          status: 200,
          headers: { "content-type": "audio/mpeg" },
        }),
      ),
    );
    await expect(
      getConfiguredSpeechProvider()?.synthesize({
        language: "en",
        text: "Hello.",
      }),
    ).rejects.toThrow("Speech provider returned empty audio.");
  });

  it("rejects declared audio over the response-size limit", async () => {
    vi.stubEnv("TTS_PROVIDER", "azure");
    vi.stubEnv("TTS_API_KEY", "test-secret");
    vi.stubEnv("TTS_REGION", "eastus");
    vi.stubEnv("TTS_ENDPOINT", "https://tts.example/v1");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(new Uint8Array([1]), {
          status: 200,
          headers: {
            "content-type": "audio/mpeg",
            "content-length": String(TTS_LIMITS.maxAudioBytes + 1),
          },
        }),
      ),
    );

    await expect(
      getConfiguredSpeechProvider()?.synthesize({
        language: "en",
        text: "Hello.",
      }),
    ).rejects.toThrow("Speech provider audio exceeded the size limit.");
  });
});
