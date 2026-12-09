import { describe, expect, it } from "vitest";

const BASE_URL = process.env.SHOBAI_BASE_URL || "http://localhost:3000";

async function fetchJson(path: string, init?: RequestInit) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { accept: "application/json", ...(init?.headers ?? {}) },
    ...init,
    cache: "no-store",
  });
  return response;
}

async function isServerAvailable(): Promise<boolean> {
  try {
    const response = await fetch(`${BASE_URL}/api/health`, {
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer(ctx: { skip: () => void }): Promise<boolean> {
  if (await isServerAvailable()) return true;
  if (process.env.REQUIRE_DEPLOYMENT_SMOKE === "1") {
    throw new Error(`Deployment smoke tests require a server at ${BASE_URL}.`);
  }
  ctx.skip();
  return false;
}

describe("Deployment smoke tests", () => {
  it("GET /api/health is public and returns bounded status", async (ctx) => {
    if (!(await ensureServer(ctx))) return;
    const response = await fetchJson("/api/health");
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      service: string;
      status: string;
      requestId: string;
      capabilities: {
        ai: { configured: boolean };
        speech: { configured: boolean };
      };
    };
    expect(payload.ok).toBe(true);
    expect(payload.service).toBe("shobai");
    expect(payload.status).toBe("healthy");
    expect(typeof payload.capabilities.ai.configured).toBe("boolean");
    expect(typeof payload.capabilities.speech.configured).toBe("boolean");
    expect(payload.requestId).toBeTruthy();
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("POST /api/extract extracts pasted text in a clean session", async (ctx) => {
    if (!(await ensureServer(ctx))) return;
    const response = await fetchJson("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "text",
        text: "Deployment smoke test. Shobai keeps numbers like 42.",
        language: "en",
      }),
    });
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { ok: boolean; requestId: string; document: unknown };
    expect(payload.ok).toBe(true);
    expect(payload.requestId).toBeTruthy();
    expect(response.headers.get("x-request-id")).toBe(payload.requestId);
  });

  it("POST /api/extract rejects cross-site browser origin", async (ctx) => {
    if (!(await ensureServer(ctx))) return;
    const response = await fetchJson("/api/extract", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      body: JSON.stringify({
        kind: "text",
        text: "This should not be processed.",
        language: "en",
      }),
    });
    expect(response.status).toBe(403);
    const payload = (await response.json()) as { ok: boolean; error: { code: string } };
    expect(payload.ok).toBe(false);
    expect(payload.error.code).toBe("FORBIDDEN_ORIGIN");
  });

  it("GET /api/speech reports configured status without leaking secrets", async (ctx) => {
    if (!(await ensureServer(ctx))) return;
    const response = await fetchJson("/api/speech");
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      requestId: string;
      speech: { configured: boolean; provider?: string; voices?: Record<string, string> };
    };
    expect(payload.ok).toBe(true);
    expect(typeof payload.speech.configured).toBe("boolean");
    // No API keys or secrets should be in the response.
    const body = JSON.stringify(payload);
    expect(body).not.toMatch(/TTS_API_KEY|AI_API_KEY|secret|password/i);
  });

  it("GET /api/ai reports configured status without leaking secrets", async (ctx) => {
    if (!(await ensureServer(ctx))) return;
    const response = await fetchJson("/api/ai");
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      requestId: string;
      ai: { configured: boolean; provider?: string; model?: string };
    };
    expect(payload.ok).toBe(true);
    expect(typeof payload.ai.configured).toBe("boolean");
    expect(response.headers.get("cache-control")).toContain("no-store");
    const body = JSON.stringify(payload);
    expect(body).not.toMatch(/TTS_API_KEY|AI_API_KEY|secret|password/i);
  });

  it("security headers are present on all responses", async (ctx) => {
    if (!(await ensureServer(ctx))) return;
    for (const path of ["/api/health", "/"]) {
      const response = await fetchJson(path);
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      if (path === "/api/health") {
        expect(response.headers.get("cache-control")).toContain("no-store");
      }
      const csp = response.headers.get("content-security-policy");
      expect(csp).toBeTruthy();
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
    }
  });
});
