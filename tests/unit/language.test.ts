import { describe, expect, it } from "vitest";
import {
  detectLanguage,
  languageMismatchWarning,
} from "@/lib/processing/language";

describe("detectLanguage", () => {
  it("detects English text", () => {
    expect(detectLanguage("Shobai reads this page.")).toBe("en");
  });

  it("detects Bangla text", () => {
    expect(detectLanguage("সবাই তথ্য পড়তে পারে।")).toBe("bn");
  });

  it("detects mixed text by dominant script", () => {
    expect(detectLanguage("সবাই Shobai তথ্য পড়তে পারে")).toBe("bn");
    expect(
      detectLanguage("Shobai makes information easy to read for সবাই"),
    ).toBe("en");
  });

  it("returns und for text without letters", () => {
    expect(detectLanguage("42 + 3.14 = 45.14")).toBe("und");
  });
});

describe("languageMismatchWarning", () => {
  it("returns null when the selection matches", () => {
    expect(languageMismatchWarning("en", "en")).toBeNull();
    expect(languageMismatchWarning("bn", "bn")).toBeNull();
    expect(languageMismatchWarning("bn", "und")).toBeNull();
  });

  it("warns when the selected language disagrees with the script", () => {
    expect(languageMismatchWarning("bn", "en")).toContain("looks mostly English");
    expect(languageMismatchWarning("en", "bn")).toContain("looks mostly Bangla");
  });
});
