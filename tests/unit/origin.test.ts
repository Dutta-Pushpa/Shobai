import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import {
  assertAllowedRequestOrigin,
  isAllowedRequestOrigin,
} from "@/lib/security/origin";

const ENDPOINT = "http://localhost:3000/api/extract";

function request(origin?: string): Request {
  return new Request(ENDPOINT, {
    method: "POST",
    headers: origin ? { origin } : undefined,
  });
}

describe("request origin policy", () => {
  it("allows requests without an Origin header", () => {
    expect(isAllowedRequestOrigin(request(), {})).toBe(true);
  });

  it("allows the same origin", () => {
    expect(
      isAllowedRequestOrigin(request("http://localhost:3000"), {}),
    ).toBe(true);
  });

  it("rejects a different origin and the opaque null origin", () => {
    expect(
      isAllowedRequestOrigin(request("https://evil.example"), {}),
    ).toBe(false);
    expect(isAllowedRequestOrigin(request("null"), {})).toBe(false);
  });

  it("allows explicitly configured origins", () => {
    expect(
      isAllowedRequestOrigin(request("https://demo.example"), {
        ALLOWED_ORIGINS: "https://demo.example,not a url",
      }),
    ).toBe(true);
  });

  it("uses the forwarded public origin behind a proxy", () => {
    const proxied = new Request("http://internal:3000/api/extract", {
      method: "POST",
      headers: {
        origin: "https://shobai.example",
        host: "shobai.example",
        "x-forwarded-proto": "https",
      },
    });

    expect(isAllowedRequestOrigin(proxied, {})).toBe(true);
  });

  it("throws a safe application error for a rejected origin", () => {
    expect(() => assertAllowedRequestOrigin(request("https://evil.example"))).toThrow(
      AppError,
    );
    try {
      assertAllowedRequestOrigin(request("https://evil.example"));
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe("FORBIDDEN_ORIGIN");
      expect((error as AppError).status).toBe(403);
    }
  });
});
