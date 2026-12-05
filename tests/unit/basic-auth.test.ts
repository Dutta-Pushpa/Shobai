import { describe, expect, it } from "vitest";
import {
  constantTimeEqual,
  getBasicAuthStatus,
  isBasicAuthAuthorized,
  parseBasicAuthorization,
} from "@/lib/security/basic-auth";

function encoded(user: string, password: string): string {
  return `Basic ${btoa(`${user}:${password}`)}`;
}

const credentials = { user: "demo", password: "correct horse battery staple" };

describe("optional basic auth", () => {
  it("is disabled when neither value is set", () => {
    expect(getBasicAuthStatus({})).toEqual({ state: "disabled" });
  });

  it("fails closed when only one value is set", () => {
    expect(getBasicAuthStatus({ SHOBAI_BASIC_AUTH_USER: "demo" })).toEqual({
      state: "misconfigured",
    });
    expect(
      getBasicAuthStatus({ SHOBAI_BASIC_AUTH_PASSWORD: "secret" }),
    ).toEqual({ state: "misconfigured" });
  });

  it("enables access control when both values are set", () => {
    expect(
      getBasicAuthStatus({
        SHOBAI_BASIC_AUTH_USER: " demo ",
        SHOBAI_BASIC_AUTH_PASSWORD: "secret",
      }),
    ).toEqual({
      state: "enabled",
      credentials: { user: "demo", password: "secret" },
    });
  });

  it("parses and checks a valid Authorization header", () => {
    const valid = encoded(credentials.user, credentials.password);
    expect(parseBasicAuthorization(valid)).toEqual(credentials);
    expect(isBasicAuthAuthorized(valid, credentials)).toBe(true);
    expect(
      isBasicAuthAuthorized(encoded("demo", "wrong"), credentials),
    ).toBe(false);
    expect(
      isBasicAuthAuthorized(encoded("other", credentials.password), credentials),
    ).toBe(false);
  });

  it("rejects malformed and non-basic headers", () => {
    expect(parseBasicAuthorization(null)).toBeNull();
    expect(parseBasicAuthorization("Bearer abc")).toBeNull();
    expect(parseBasicAuthorization("Basic !!!")).toBeNull();
    expect(parseBasicAuthorization("Basic bm9jb2xvbg==")).toBeNull();
    expect(isBasicAuthAuthorized("Basic !!!", credentials)).toBe(false);
  });

  it("compares without exiting early on the first mismatched character", () => {
    expect(constantTimeEqual("same", "same")).toBe(true);
    expect(constantTimeEqual("same", "samf")).toBe(false);
    expect(constantTimeEqual("short", "longer")).toBe(false);
  });
});
