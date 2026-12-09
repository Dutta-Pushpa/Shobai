import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleAiStatus } from "@/lib/api/ai-handler";
import type { AiStatusSuccess } from "@/types/ai";

beforeEach(() => {
  vi.stubEnv("AI_API_URL", "");
  vi.stubEnv("AI_API_KEY", "");
  vi.stubEnv("AI_MODEL", "");
  vi.stubEnv("AI_JSON_MODE", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/api/ai", () => {
  it("reports AI as not configured without exposing secrets", async () => {
    const response = await handleAiStatus();
    const payload = (await response.json()) as AiStatusSuccess;

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect(payload.ai).toEqual({ configured: false });
    expect(JSON.stringify(payload)).not.toMatch(/api[_-]?key|secret/i);
  });

  it("reports a configured provider without exposing the endpoint or key", async () => {
    vi.stubEnv("AI_API_URL", "https://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "super-secret-key");
    vi.stubEnv("AI_MODEL", "test-model");

    const response = await handleAiStatus();
    const payload = (await response.json()) as AiStatusSuccess;

    expect(payload.ai).toEqual({
      configured: true,
      provider: "openai-compatible",
      model: "test-model",
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("super-secret-key");
    expect(serialized).not.toContain("ai.example");
  });

  it("treats a non-HTTPS provider URL as not configured", async () => {
    vi.stubEnv("AI_API_URL", "http://ai.example/v1/chat/completions");
    vi.stubEnv("AI_API_KEY", "test-key");
    vi.stubEnv("AI_MODEL", "test-model");

    const response = await handleAiStatus();
    const payload = (await response.json()) as AiStatusSuccess;

    expect(payload.ai).toEqual({ configured: false });
  });
});
