import { describe, expect, it } from "vitest";
import {
  excerpt,
  extractKeySentences,
  splitSentences,
} from "@/lib/processing/readability";

describe("readability helpers", () => {
  it("splits English and Bangla sentences", () => {
    expect(splitSentences("One. Two! Three?")).toEqual([
      "One.",
      "Two!",
      "Three?",
    ]);
    expect(splitSentences("প্রথম বাক্য। দ্বিতীয় বাক্য।")).toEqual([
      "প্রথম বাক্য।",
      "দ্বিতীয় বাক্য।",
    ]);
  });

  it("extracts representative source sentences without rewriting", () => {
    const text =
      "Shobai keeps the source visible. The source text stays separate from generated output. Generated output must be labelled. The source text is inspectable.";
    const keySentences = extractKeySentences(text, 2);

    expect(keySentences).toHaveLength(2);
    for (const sentence of keySentences) {
      expect(text).toContain(sentence);
    }
    expect(keySentences.join(" ")).toContain("source");
  });

  it("returns all sentences when the text is short", () => {
    expect(extractKeySentences("One sentence only.", 3)).toEqual([
      "One sentence only.",
    ]);
  });

  it("clips excerpts on a word boundary", () => {
    expect(excerpt("alpha beta gamma delta", 12)).toBe("alpha beta…");
  });
});
