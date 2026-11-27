import { z } from "zod";
import { INPUT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import type { ProcessedDocument } from "@/types/content";

const sourceReferenceSchema = z.string().min(1).max(120);

export const contentSectionSchema = z.strictObject({
  id: z.string().min(1).max(120),
  heading: z.string().min(1).max(500).optional(),
  originalText: z.string().min(1).max(INPUT_LIMITS.maxSectionChars),
  simpleText: z.string().min(1).max(INPUT_LIMITS.maxSectionChars).optional(),
  keyPoints: z.array(z.string().min(1).max(1_000)).max(50),
  definitions: z
    .array(
      z.strictObject({
        term: z.string().min(1).max(300),
        explanation: z.string().min(1).max(2_000),
      }),
    )
    .max(100),
  imageDescriptions: z
    .array(
      z.strictObject({
        description: z.string().min(1).max(2_000),
        confidenceNote: z.string().min(1).max(1_000).optional(),
        sourceRef: sourceReferenceSchema.optional(),
      }),
    )
    .max(50),
  sourceRefs: z.array(sourceReferenceSchema).max(50),
  uncertainties: z.array(z.string().min(1).max(1_000)).max(50),
});

export const processedDocumentSchema = z.strictObject({
  id: z.string().min(1).max(120),
  language: z.enum(["bn", "en", "und"]),
  title: z.string().min(1).max(INPUT_LIMITS.maxTitleChars).optional(),
  source: z.strictObject({
    kind: z.enum(["text", "pdf", "image"]),
    filename: z.string().min(1).max(255).optional(),
    mimeType: z.string().min(1).max(120).optional(),
    byteSize: z
      .number()
      .int()
      .nonnegative()
      .max(INPUT_LIMITS.maxFileBytes)
      .optional(),
    pageCount: z.number().int().positive().max(INPUT_LIMITS.maxPdfPages).optional(),
  }),
  sections: z.array(contentSectionSchema).min(1).max(INPUT_LIMITS.maxSections),
  adaptation: z
    .strictObject({
      status: z.enum([
        "disabled",
        "not_configured",
        "complete",
        "partial",
        "failed",
      ]),
      provider: z.string().min(1).max(120).optional(),
      model: z.string().min(1).max(200).optional(),
      warnings: z.array(z.string().min(1).max(1_000)).max(50),
    })
    .optional(),
  report: z.strictObject({
    extractionStatus: z.enum(["complete", "partial", "failed"]),
    generatedOutputs: z.array(z.string().min(1).max(300)).max(50),
    warnings: z.array(z.string().min(1).max(1_000)).max(50),
  }),
});

export function validateProcessedDocument(value: unknown): ProcessedDocument {
  const result = processedDocumentSchema.safeParse(value);
  if (!result.success) {
    throw new AppError("INTERNAL", {
      cause: new Error(`Invalid processed document: ${result.error.message}`),
    });
  }
  return result.data;
}
