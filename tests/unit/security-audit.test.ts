import { describe, expect, it } from "vitest";
import {
  auditSecrets,
  auditSecretsInText,
  checkOriginConfig,
} from "@/lib/security/audit";

describe("auditSecretsInText", () => {
  it("detects NEXT_PUBLIC secret variables", () => {
    const matches = auditSecretsInText(
      "app/page.tsx",
      "const key = process.env.NEXT_PUBLIC_API_KEY;",
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].rule).toBe("NEXT_PUBLIC secret variable");
  });

  it("detects API key assignments", () => {
    const matches = auditSecretsInText(
      "lib/ai/openai-compatible.ts",
      "const apiKey = sk_1234567890abcdef1234;",
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.some((m) => m.rule === "API key assignment")).toBe(true);
  });

  it("detects bearer tokens", () => {
    const matches = auditSecretsInText(
      "lib/tts/azure.ts",
      "Authorization: Bearer a1b2c3d4e5f6a7b8c9d0e1f2",
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.some((m) => m.rule === "Bearer token")).toBe(true);
  });

  it("detects private key blocks", () => {
    const matches = auditSecretsInText(
      "config.pem",
      "-----BEGIN PRIVATE KEY-----",
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.some((m) => m.rule === "Private key block")).toBe(true);
  });

  it("returns no matches for clean files", () => {
    const matches = auditSecretsInText(
      "app/page.tsx",
      "export default function Page() { return <h1>Hello</h1>; }",
    );
    expect(matches).toEqual([]);
  });

  it("reports correct line numbers", () => {
    const matches = auditSecretsInText(
      "config.ts",
      'line one\nconst secret = "abcdefghijklmnop";\nline three',
    );
    expect(matches.length).toBe(1);
    expect(matches[0].line).toBe(2);
  });

  it("does not flag environment references as hard-coded secrets", () => {
    const matches = auditSecretsInText(
      "lib/security/basic-auth.ts",
      "const password = process.env.SHOBAI_BASIC_AUTH_PASSWORD;",
    );
    expect(matches).toEqual([]);
  });
});

describe("auditSecrets", () => {
  it("scans multiple files", () => {
    const matches = auditSecrets([
      { path: "clean.ts", contents: "const x = 1;" },
      { path: "secret.ts", contents: "const key = process.env.NEXT_PUBLIC_KEY;" },
    ]);
    expect(matches.length).toBe(1);
    expect(matches[0].file).toBe("secret.ts");
  });
});

describe("checkOriginConfig", () => {
  it("returns valid for clean config", () => {
    const result = checkOriginConfig({
      ALLOWED_ORIGINS: "https://shobai.example",
      SHOBAI_BASIC_AUTH_USER: "user",
      SHOBAI_BASIC_AUTH_PASSWORD: "pass",
    });
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("detects misconfigured basic auth (user only)", () => {
    const result = checkOriginConfig({
      SHOBAI_BASIC_AUTH_USER: "user",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("SHOBAI_BASIC_AUTH_USER"))).toBe(
      true,
    );
  });

  it("detects misconfigured basic auth (password only)", () => {
    const result = checkOriginConfig({
      SHOBAI_BASIC_AUTH_PASSWORD: "pass",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("SHOBAI_BASIC_AUTH_PASSWORD"))).toBe(
      true,
    );
  });

  it("detects invalid ALLOWED_ORIGINS URLs", () => {
    const result = checkOriginConfig({
      ALLOWED_ORIGINS: "not-a-url, https://valid.example",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("not-a-url"))).toBe(true);
  });

  it("returns valid when no origins configured", () => {
    const result = checkOriginConfig({});
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });
});