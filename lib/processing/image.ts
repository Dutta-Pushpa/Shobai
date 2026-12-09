import { AppError } from "@/lib/errors";
import {
  detectLanguage,
  languageMismatchWarning,
} from "@/lib/processing/language";
import { recognizeImage } from "@/lib/processing/ocr";
import {
  normalizeText,
  normalizeTitle,
  splitIntoSections,
  titleFromFilename,
} from "@/lib/processing/text";
import type { ProcessedDocument } from "@/types/content";

export async function buildImageDocument(input: {
  bytes: Uint8Array;
  filename: string;
  mimeType: "image/png" | "image/jpeg";
  language: "bn" | "en";
  title?: string;
  deadlineAt?: number;
}): Promise<ProcessedDocument> {
  if (input.deadlineAt !== undefined && Date.now() >= input.deadlineAt) {
    throw new AppError("TIMEOUT");
  }

  const byteSize = input.bytes.byteLength;
  const ocr = await recognizeImage({
    bytes: input.bytes,
    language: input.language,
  });

  if (input.deadlineAt !== undefined && Date.now() >= input.deadlineAt) {
    throw new AppError("TIMEOUT");
  }

  const normalized = normalizeText(ocr.text);
  if (!normalized) {
    throw new AppError("NO_TEXT", {
      nextStep:
        "Try a clearer image with larger text, or paste the text instead. Machine OCR cannot read every image.",
    });
  }

  const warnings = [
    "Text was read from an image by machine OCR and may contain errors. Check it against the original image.",
  ];
  const mismatch = languageMismatchWarning(
    input.language,
    detectLanguage(normalized),
  );
  if (mismatch) warnings.push(mismatch);

  const { sections, truncated } = splitIntoSections(normalized, {
    blockRef: () => "image:1",
    startIndex: 0,
    detectHeadings: false,
  });

  if (ocr.confidence < 75) {
    const note = `Machine OCR confidence was ${Math.round(ocr.confidence)}%. Some characters may be wrong.`;
    for (const section of sections) section.uncertainties.push(note);
    warnings.push(note);
  }
  if (truncated) {
    warnings.push(
      "Only the first part of the image text was kept because it exceeded the section limit.",
    );
  }

  return {
    id: `doc-${crypto.randomUUID()}`,
    language: input.language,
    title: normalizeTitle(input.title) ?? titleFromFilename(input.filename),
    source: {
      kind: "image",
      filename: input.filename,
      mimeType: input.mimeType,
      byteSize,
    },
    sections,
    report: {
      extractionStatus: "partial",
      generatedOutputs: [],
      warnings,
    },
  };
}
