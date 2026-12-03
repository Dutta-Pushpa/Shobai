import { describe, expect, it } from "vitest";
import { TTS_LIMITS } from "@/lib/config";
import { splitSpeechText } from "@/lib/processing/speech";

describe("splitSpeechText", () => {
  it("keeps short text in one chunk", () => {
    expect(splitSpeechText("  এক ছোট বাক্য।  ", 100)).toEqual([
      "এক ছোট বাক্য।",
    ]);
  });

  it("splits Bangla text at sentence boundaries under the limit", () => {
    const text = "প্রথম বাক্য। দ্বিতীয় বাক্য। তৃতীয় বাক্য।";
    const chunks = splitSpeechText(text, 20);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 20)).toBe(true);
    expect(chunks.join(" ")).toBe(text);
  });

  it("does not drop words when a word is longer than the limit", () => {
    const text = "শব্দ " + "অ".repeat(25) + " শেষ";
    const chunks = splitSpeechText(text, 10);

    expect(chunks.every((chunk) => chunk.length <= 10)).toBe(true);
    expect(chunks.join("")).toContain("শব্দ");
    expect(chunks.join("")).toContain("শেষ");
    expect(chunks.join("")).toContain("অ".repeat(25));
  });

  it("uses the configured contract chunk size", () => {
    const text = "A sentence. ".repeat(500);
    const chunks = splitSpeechText(text, TTS_LIMITS.maxChars);
    expect(chunks.every((chunk) => chunk.length <= TTS_LIMITS.maxChars)).toBe(
      true,
    );
  });
});
