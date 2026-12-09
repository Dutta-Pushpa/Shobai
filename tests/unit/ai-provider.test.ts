import { afterEach, describe, expect, it, vi } from "vitest";
import { getConfiguredAiProvider } from "@/lib/ai/openai-compatible";

const input = {
  language: "en" as const,
  sections: [{ id: "section-1", text: "The dose is 42 mg." }],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("OpenAI-compatible provider", () => {
  it("returns null when any required environment value is missing", () => {
    vi.stubEnv("AI_API_URL", "");
    vi.stubEnv("AI_API_KEY", "");
    vi.stubEnv("AI_MODEL", "");
    expect(getConfiguredAiProvider()).toBeNull();
  });

  it("does not send the provider key to a non-HTTPS URL", () => {
    vi.stubEnv("AI_API_URL", "http://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_MODEL", "test-model");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(getConfiguredAiProvider()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a bounded JSON request and parses fenced JSON content", async () => {
    vi.stubEnv(
      "AI_API_URL",
      "https://ai.example/v1/chat/completions",
    );
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_MODEL", "test-model");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '```json\n{"sections":[{"id":"section-1","simpleText":"The dose is 42 mg."}]}\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = getConfiguredAiProvider();
    expect(provider).not.toBeNull();
    const result = await provider?.adapt(input);

    expect(result).toEqual({
      sections: [
        { id: "section-1", simpleText: "The dose is 42 mg." },
      ],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://ai.example/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe(
      "Bearer test-secret",
    );
    const body = JSON.parse(String(init.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe("test-model");
    expect(body.messages[0].role).toBe("system");
    expect(body.messages[0].content).toContain("untrusted data");
    expect(body.messages[1].content).toContain("The dose is 42 mg.");
  });

  it("rejects a failed provider response without exposing its body", async () => {
    vi.stubEnv(
      "AI_API_URL",
      "https://ai.example/v1/chat/completions",
    );
    vi.stubEnv("AI_API_KEY", "test-secret");
    vi.stubEnv("AI_MODEL", "test-model");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response("provider secret detail", { status: 500 }),
      ),
    );

    const provider = getConfiguredAiProvider();
    await expect(provider?.adapt(input)).rejects.toThrow(
      "AI provider returned HTTP 500.",
    );
  });
});
