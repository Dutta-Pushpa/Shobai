import { describe, expect, it } from "vitest";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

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

describe("Deployment smoke tests", () => {
  it("GET /api/health is public and returns bounded status", async () => {
    if (!(await isServerAvailable())) {
      console.log("Skipping: no server available at", BASE_URL);
      return;
    }
    const response = await fetchJson("/api/health");
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      service: string;
      status: string;
      requestId: string;
    };
    expect(payload.ok).toBe(true);
    expect(payload.service).toBe("shobai");
    expect(payload.status).toBe("healthy");
    expect(payload.requestId).toBeTruthy();
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("POST /api/extract extracts pasted text in a clean session", async () => {
    if (!(await isServerAvailable())) {
      console.log("Skipping: no server available at", BASE_URL);
      return;
    }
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

  it("POST /api/extract rejects cross-site browser origin", async () => {
    if (!(await isServerAvailable())) {
      console.log("Skipping: no server available at", BASE_URL);
      return;
    }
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

  it("GET /api/speech reports configured status without leaking secrets", async () => {
    if (!(await isServerAvailable())) {
      console.log("Skipping: no server available at", BASE_URL);
      return;
    }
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

  it("security headers are present on all responses", async () => {
    if (!(await isServerAvailable())) {
      console.log("Skipping: no server available at", BASE_URL);
      return;
    }
    const response = await fetchJson("/api/health");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toContain("no-store");
    const csp = response.headers.get("content-security-policy");
    expect(csp).toBeTruthy();
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });
});
