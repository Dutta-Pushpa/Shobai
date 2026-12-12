import {
  extractText,
  getDocumentProxy,
  inspectPages,
  renderPageAsImage,
} from "unpdf";
import { INPUT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import {
  detectLanguage,
  languageMismatchWarning,
} from "@/lib/processing/language";
import { recognizeImage } from "@/lib/processing/ocr";
import { calculateOcrRenderWidth } from "@/lib/processing/pdf-render";
import {
  normalizeText,
  normalizeTitle,
  splitIntoSections,
  titleFromFilename,
} from "@/lib/processing/text";
import type { ContentSection, ProcessedDocument } from "@/types/content";

type PdfDocument = Awaited<ReturnType<typeof getDocumentProxy>>;

type OcrPage = {
  pageNumber: number;
  confidence: number;
};

type OcrPagesResult = {
  pageTexts: string[];
  ocrPages: OcrPage[];
  failedPages: number[];
  skippedPages: number[];
  ocrUnavailable: boolean;
};

function isPasswordError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name.toLowerCase().includes("password") ||
    /password/i.test(error.message)
  );
}

function formatPageList(pages: number[]): string {
  const visible = pages.slice(0, 10).join(", ");
  return pages.length > 10
    ? `${visible}, and ${pages.length - 10} more`
    : visible;
}

function pageNumberFromSection(section: ContentSection): number | null {
  const reference = section.sourceRefs.find((item) => item.startsWith("page:"));
  if (!reference) return null;
  const number = Number(reference.slice("page:".length).split("/part:")[0]);
  return Number.isInteger(number) && number > 0 ? number : null;
}

/**
 * Scanned PDF pages have no text layer. Render only empty pages that contain an
 * image, then OCR them sequentially. OCR is capped because each page is slow.
 */
async function ocrEmptyPages(input: {
  pdf: PdfDocument;
  pageTexts: string[];
  language: "bn" | "en";
  deadlineAt?: number;
}): Promise<OcrPagesResult> {
  const pageTexts = [...input.pageTexts];
  const emptyPages = pageTexts
    .map((page, index) => (normalizeText(page) ? null : index + 1))
    .filter((pageNumber): pageNumber is number => pageNumber !== null);

  if (emptyPages.length === 0) {
    return {
      pageTexts,
      ocrPages: [],
      failedPages: [],
      skippedPages: [],
      ocrUnavailable: false,
    };
  }

  let imagePages: Set<number> | null = null;
  try {
    const inspection = await inspectPages(input.pdf);
    imagePages = new Set(
      inspection.pages
        .map((page, index) => ({ page, pageNumber: index + 1 }))
        .filter(({ page }) => page.imageCount > 0)
        .map(({ pageNumber }) => pageNumber),
    );
  } catch {
    // If inspection fails, try every empty page up to the OCR cap.
    imagePages = null;
  }

  const candidates = imagePages
    ? emptyPages.filter((pageNumber) => imagePages.has(pageNumber))
    : emptyPages;
  const selected = candidates.slice(0, INPUT_LIMITS.maxOcrPages);
  const skippedPages = candidates.slice(INPUT_LIMITS.maxOcrPages);
  const ocrPages: OcrPage[] = [];
  const failedPages: number[] = [];
  let ocrUnavailable = false;

  for (const pageNumber of selected) {
    if (input.deadlineAt !== undefined && Date.now() >= input.deadlineAt) {
      throw new AppError("TIMEOUT");
    }

    try {
      const page = await input.pdf.getPage(pageNumber);
      let renderWidth: number;
      try {
        const viewport = page.getViewport({ scale: 1 });
        renderWidth = calculateOcrRenderWidth(
          viewport.width,
          viewport.height,
        );
      } finally {
        page.cleanup();
      }

      const png = await renderPageAsImage(input.pdf, pageNumber, {
        canvasImport: () => import("@napi-rs/canvas"),
        width: renderWidth,
      });
      const result = await recognizeImage({
        bytes: png,
        language: input.language,
      });
      const text = normalizeText(result.text);
      if (text) {
        pageTexts[pageNumber - 1] = text;
        ocrPages.push({ pageNumber, confidence: result.confidence });
      } else {
        failedPages.push(pageNumber);
      }
    } catch (error) {
      if (error instanceof AppError && error.code === "OCR_UNAVAILABLE") {
        // Keep any text-layer pages that were already extracted. Only the
        // remaining image-only pages are lost.
        ocrUnavailable = true;
        failedPages.push(pageNumber);
        break;
      }
      failedPages.push(pageNumber);
    }
  }

  return {
    pageTexts,
    ocrPages,
    failedPages,
    skippedPages,
    ocrUnavailable,
  };
}

export async function buildPdfDocument(input: {
  bytes: Uint8Array;
  filename: string;
  language: "bn" | "en";
  title?: string;
  deadlineAt?: number;
}): Promise<ProcessedDocument> {
  if (input.deadlineAt !== undefined && Date.now() >= input.deadlineAt) {
    throw new AppError("TIMEOUT");
  }

  let pageTexts: string[] = [];
  let pageCount = 0;
  let ocrPages: OcrPage[] = [];
  let failedOcrPages: number[] = [];
  let skippedOcrPages: number[] = [];
  let ocrUnavailable = false;
  // PDF.js may transfer the buffer to a worker, which detaches the original.
  const byteSize = input.bytes.byteLength;

  let pdf: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;
  try {
    pdf = await getDocumentProxy(input.bytes);
    pageCount = pdf.numPages;

    if (pageCount > INPUT_LIMITS.maxPdfPages) {
      throw new AppError("TOO_MANY_PAGES");
    }

    const result = await extractText(pdf, { mergePages: false });
    pageTexts = Array.isArray(result.text)
      ? result.text
      : [result.text as string];

    if (input.deadlineAt !== undefined && Date.now() >= input.deadlineAt) {
      throw new AppError("TIMEOUT");
    }

    const ocr = await ocrEmptyPages({
      pdf,
      pageTexts,
      language: input.language,
      deadlineAt: input.deadlineAt,
    });
    pageTexts = ocr.pageTexts;
    ocrPages = ocr.ocrPages;
    failedOcrPages = ocr.failedPages;
    skippedOcrPages = ocr.skippedPages;
    ocrUnavailable = ocr.ocrUnavailable;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isPasswordError(error)) {
      throw new AppError("ENCRYPTED_PDF", { cause: error });
    }
    throw new AppError("CORRUPT_FILE", { cause: error });
  } finally {
    await pdf?.cleanup().catch(() => undefined);
  }

  const normalizedPages = pageTexts.map((page) => normalizeText(page ?? ""));
  const emptyPages: number[] = [];
  const sections: ContentSection[] = [];
  let truncated = false;

  normalizedPages.forEach((pageText, index) => {
    if (!pageText) {
      emptyPages.push(index + 1);
      return;
    }

    const startIndex = sections.length;
    const pageResult = splitIntoSections(pageText, {
      blockRef: () => `page:${index + 1}`,
      startIndex,
      detectHeadings: false,
    });

    if (pageText.length < 40) {
      for (const section of pageResult.sections) {
        section.uncertainties.push(
          "Only a small amount of text was found on this page.",
        );
      }
    }

    sections.push(...pageResult.sections);
    truncated = truncated || pageResult.truncated;
  });

  if (sections.length === 0) {
    if (ocrUnavailable) {
      throw new AppError("OCR_UNAVAILABLE", {
        nextStep:
          "This PDF has no text layer and image text extraction is temporarily unavailable. Paste the text, upload the page as a PNG/JPEG image, or try again later.",
      });
    }
    throw new AppError("NO_TEXT", {
      nextStep:
        "No readable text was found after text extraction and OCR. Try a clearer, higher-resolution scan, upload the page as a PNG/JPEG image, or paste the text instead.",
    });
  }

  const ocrConfidence = new Map(
    ocrPages.map((page) => [page.pageNumber, page.confidence]),
  );
  for (const section of sections) {
    const pageNumber = pageNumberFromSection(section);
    if (pageNumber === null || !ocrConfidence.has(pageNumber)) continue;

    section.uncertainties.push(
      "This page was read by machine OCR. Check names, numbers, and punctuation against the original.",
    );
    const confidence = ocrConfidence.get(pageNumber) ?? 0;
    if (confidence < 75) {
      section.uncertainties.push(
        `Machine OCR confidence on this page was ${Math.round(confidence)}%. Some characters may be wrong.`,
      );
    }
  }

  const warnings: string[] = [];
  if (ocrPages.length > 0) {
    const pages = ocrPages.map((page) => page.pageNumber);
    warnings.push(
      `Page${pages.length === 1 ? "" : "s"} ${formatPageList(
        pages,
      )} had no text layer and ${pages.length === 1 ? "was" : "were"} read by machine OCR. Check the text against the original.`,
    );
  }
  if (ocrUnavailable) {
    warnings.push(
      "Image text extraction was temporarily unavailable, so remaining scanned pages were not processed. Any extracted text above is still available.",
    );
  }
  if (failedOcrPages.length > 0) {
    warnings.push(
      `OCR did not find readable text on page${failedOcrPages.length === 1 ? "" : "s"} ${formatPageList(
        failedOcrPages,
      )}.`,
    );
  }
  if (skippedOcrPages.length > 0) {
    warnings.push(
      `Only the first ${INPUT_LIMITS.maxOcrPages} scanned pages were OCR'd. Page${skippedOcrPages.length === 1 ? "" : "s"} ${formatPageList(
        skippedOcrPages,
      )} ${skippedOcrPages.length === 1 ? "was" : "were"} not processed.`,
    );
  }
  if (emptyPages.length > 0) {
    warnings.push(
      `Page${emptyPages.length === 1 ? "" : "s"} ${formatPageList(
        emptyPages,
      )} still had no extractable text. They may be blank, unreadable, or use an unsupported scan layout.`,
    );
  }
  if (truncated) {
    warnings.push(
      `Only the first ${INPUT_LIMITS.maxSections} sections were kept. The document is longer than this build returns in one result.`,
    );
  }

  const allText = normalizedPages.join("\n\n");
  const mismatch = languageMismatchWarning(
    input.language,
    detectLanguage(allText),
  );
  if (mismatch) warnings.push(mismatch);

  return {
    id: `doc-${crypto.randomUUID()}`,
    language: input.language,
    title: normalizeTitle(input.title) ?? titleFromFilename(input.filename),
    source: {
      kind: "pdf",
      filename: input.filename,
      mimeType: "application/pdf",
      byteSize,
      pageCount,
    },
    sections,
    report: {
      extractionStatus:
        emptyPages.length > 0 ||
        truncated ||
        failedOcrPages.length > 0 ||
        skippedOcrPages.length > 0
          ? "partial"
          : "complete",
      generatedOutputs: [],
      warnings,
    },
  };
}
