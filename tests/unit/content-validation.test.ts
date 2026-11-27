import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { validateProcessedDocument } from "@/lib/validation/content";

function validDocument() {
  return {
    id: "doc-1",
    language: "en" as const,
    title: "Sample",
    source: { kind: "text" as const, byteSize: 12 },
    sections: [
      {
        id: "section-1",
        originalText: "Hello world.",
        keyPoints: [],
        definitions: [],
        imageDescriptions: [],
        sourceRefs: ["text:1"],
        uncertainties: [],
      },
    ],
    report: {
      extractionStatus: "complete" as const,
      generatedOutputs: [],
      warnings: [],
    },
  };
}

function expectInvalid(value: unknown): void {
  try {
    validateProcessedDocument(value);
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe("INTERNAL");
    return;
  }
  throw new Error("Expected the document to be rejected");
}

describe("validateProcessedDocument", () => {
  it("accepts a valid document", () => {
    const document = validDocument();
    expect(validateProcessedDocument(document)).toEqual(document);
  });

  it("rejects a document without a source", () => {
    const document = validDocument() as Record<string, unknown>;
    delete document.source;
    expectInvalid(document);
  });

  it("rejects empty section text", () => {
    const document = validDocument();
    document.sections[0].originalText = "";
    expectInvalid(document);
  });

  it("rejects sections over the character limit", () => {
    const document = validDocument();
    document.sections[0].originalText = "a".repeat(12_001);
    expectInvalid(document);
  });

  it("rejects unknown fields", () => {
    expectInvalid({ ...validDocument(), unexpected: true });
  });
});
