import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import {
  buildTextDocument,
  normalizeText,
  splitIntoSections,
} from "@/lib/processing/text";

function expectAppError(callback: () => unknown, code: string): void {
  try {
    callback();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    return;
  }
  throw new Error(`Expected AppError with code ${code}`);
}

describe("normalizeText", () => {
  it("normalizes line endings and excess blank lines", () => {
    expect(normalizeText("  One\r\n\r\n\r\nTwo  \r\n")).toBe("One\n\nTwo");
  });
});

describe("splitIntoSections", () => {
  it("keeps chunk references under the same source block", () => {
    const longText = "Sentence one. ".repeat(1_000);
    const result = splitIntoSections(longText, {
      blockRef: () => "text:1",
      startIndex: 0,
    });

    expect(result.sections.length).toBeGreaterThan(1);
    expect(result.sections[0].sourceRefs).toEqual(["text:1"]);
    expect(result.sections[1].sourceRefs).toEqual(["text:1/part:2"]);
  });

  it("does not treat heading-like blocks as headings when disabled", () => {
    const result = splitIntoSections("Introduction\n\nBody text.", {
      blockRef: (index) => `page:${index + 1}`,
      startIndex: 0,
      detectHeadings: false,
    });

    expect(result.sections).toHaveLength(2);
    expect(result.sections[0].heading).toBeUndefined();
  });
});

describe("buildTextDocument", () => {
  it("extracts paragraphs, headings, and source references", () => {
    const document = buildTextDocument({
      text: "Introduction\n\nShobai helps people read. Numbers 42 and 3.14 stay.\n\nMethods\n\nWe tested text input.",
      language: "en",
      title: "  Sample   document  ",
    });

    expect(document.title).toBe("Sample document");
    expect(document.source).toMatchObject({ kind: "text" });
    expect(document.sections).toHaveLength(2);
    expect(document.sections[0]).toMatchObject({
      heading: "Introduction",
      originalText:
        "Shobai helps people read. Numbers 42 and 3.14 stay.",
      sourceRefs: ["text:2"],
    });
    expect(document.sections[1]).toMatchObject({
      heading: "Methods",
      originalText: "We tested text input.",
      sourceRefs: ["text:4"],
    });
    expect(document.report.extractionStatus).toBe("complete");
    expect(document.report.generatedOutputs).toEqual([]);
    expect(document.report.warnings).toEqual([]);
  });

  it("keeps Bangla text and does not warn for a matching selection", () => {
    const document = buildTextDocument({
      text: "সবাই তথ্য পড়তে পারে।\n\nনাম: রহিম, সংখ্যা ৪২।",
      language: "bn",
    });

    expect(document.language).toBe("bn");
    expect(document.sections).toHaveLength(2);
    expect(document.report.warnings).toEqual([]);
  });

  it("warns when the selected language disagrees with the script", () => {
    const document = buildTextDocument({
      text: "This is an English paragraph with no Bangla characters.",
      language: "bn",
    });

    expect(document.report.warnings[0]).toContain("looks mostly English");
  });

  it("rejects empty input", () => {
    expectAppError(
      () => buildTextDocument({ text: "   \n  ", language: "en" }),
      "EMPTY_INPUT",
    );
  });

  it("rejects text over the character limit", () => {
    expectAppError(
      () =>
        buildTextDocument({
          text: "a".repeat(60_001),
          language: "en",
        }),
      "TEXT_TOO_LARGE",
    );
  });

  it("marks truncated documents as partial", () => {
    const blocks = Array.from(
      { length: 305 },
      (_, index) => `Paragraph ${index + 1} has a complete sentence.`,
    ).join("\n\n");

    const document = buildTextDocument({ text: blocks, language: "en" });

    expect(document.sections).toHaveLength(300);
    expect(document.report.extractionStatus).toBe("partial");
    expect(document.report.warnings[0]).toContain("first 300 sections");
  });
});
