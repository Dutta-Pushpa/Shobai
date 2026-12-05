import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPdfDocument } from "@/lib/processing/pdf";

function fixture(name: string): Uint8Array {
  return new Uint8Array(
    readFileSync(path.join(process.cwd(), "tests", "fixtures", name)),
  );
}

function extract(name: string, language: "bn" | "en" = "en") {
  return buildPdfDocument({
    bytes: fixture(name),
    filename: name,
    language,
  });
}

describe("buildPdfDocument", () => {
  it("extracts text pages with page references", async () => {
    const document = await extract("text.pdf");

    expect(document.source).toMatchObject({
      kind: "pdf",
      filename: "text.pdf",
      pageCount: 2,
    });
    expect(document.source.byteSize).toBeGreaterThan(0);
    expect(document.sections).toHaveLength(2);
    expect(document.sections[0].sourceRefs).toEqual(["page:1"]);
    expect(document.sections[0].originalText).toContain(
      "Shobai extraction test page one.",
    );
    expect(document.sections[1].sourceRefs).toEqual(["page:2"]);
    expect(document.report.extractionStatus).toBe("complete");
  });

  it("reports empty pages as a partial extraction", async () => {
    const document = await extract("partial.pdf");

    expect(document.source.pageCount).toBe(2);
    expect(document.report.extractionStatus).toBe("partial");
    expect(document.report.warnings[0]).toContain("Page 2");
    expect(document.report.warnings[0]).toContain("no extractable text");
  });

  it("OCRs a scanned PDF page and labels the result complete", async () => {
    const document = await extract("scanned.pdf");

    expect(document.source).toMatchObject({
      kind: "pdf",
      filename: "scanned.pdf",
      pageCount: 1,
    });
    expect(document.report.extractionStatus).toBe("complete");
    expect(document.sections[0].sourceRefs).toEqual(["page:1"]);
    expect(document.sections[0].originalText).toContain(
      "Shobai reads this page.",
    );
    expect(document.sections[0].originalText).toContain("Numbers 42 and 3.14");
    expect(document.sections[0].uncertainties.join(" ")).toContain(
      "machine OCR",
    );
    expect(document.report.warnings.join(" ")).toContain("machine OCR");
  });

  it("rejects a PDF with no readable text after OCR", async () => {
    await expect(extract("blank-scan.pdf")).rejects.toMatchObject({
      code: "NO_TEXT",
    });
  });

  it(
    "OCRs a public-domain real scan with low-confidence disclosure",
    async () => {
      const document = await extract("real-english-scan.pdf");
      const text = document.sections
        .map((section) => section.originalText)
        .join(" ")
        .toUpperCase();

      expect(document.source.pageCount).toBe(1);
      expect(document.report.extractionStatus).toBe("complete");
      expect(document.sections[0].sourceRefs).toEqual(["page:1"]);
      expect(text).toContain("WILLIAM GILLETTE");
      expect(text).toContain("SHERLOCK HOLMES");
      expect(document.report.warnings.join(" ")).toContain("machine OCR");
      expect(document.sections[0].uncertainties.join(" ")).toContain(
        "confidence",
      );
    },
    60_000,
  );

  it("rejects a PDF over the page limit", async () => {
    await expect(extract("many-pages.pdf")).rejects.toMatchObject({
      code: "TOO_MANY_PAGES",
    });
  });

  it("rejects password-protected PDFs", async () => {
    await expect(extract("encrypted.pdf")).rejects.toMatchObject({
      code: "ENCRYPTED_PDF",
    });
  });

  it("rejects corrupt PDFs", async () => {
    await expect(extract("corrupt.pdf")).rejects.toMatchObject({
      code: "CORRUPT_FILE",
    });
  });
});
