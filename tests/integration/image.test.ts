import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildImageDocument } from "@/lib/processing/image";

function fixture(name: string): Uint8Array {
  return new Uint8Array(
    readFileSync(path.join(process.cwd(), "tests", "fixtures", name)),
  );
}

describe("buildImageDocument", () => {
  it("extracts English text with an OCR warning", async () => {
    const document = await buildImageDocument({
      bytes: fixture("english.png"),
      filename: "english.png",
      mimeType: "image/png",
      language: "en",
    });

    const text = document.sections.map((section) => section.originalText).join("\n");
    expect(text).toContain("Shobai");
    expect(text).toContain("42");
    expect(document.source.kind).toBe("image");
    expect(document.source.byteSize).toBeGreaterThan(0);
    expect(document.sections[0].sourceRefs).toEqual(["image:1"]);
    expect(document.report.extractionStatus).toBe("partial");
    expect(
      document.report.warnings.some((warning) => warning.includes("machine OCR")),
    ).toBe(true);
  }, 60_000);

  it("extracts Bangla text when Bangla is selected", async () => {
    const document = await buildImageDocument({
      bytes: fixture("bangla.png"),
      filename: "bangla.png",
      mimeType: "image/png",
      language: "bn",
    });

    const text = document.sections.map((section) => section.originalText).join("\n");
    expect(text).toContain("সবাই");
    expect(document.language).toBe("bn");
    expect(document.report.extractionStatus).toBe("partial");
  }, 60_000);
});
