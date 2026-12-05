import { z } from "zod";

export const FEEDBACK_LIMITS = {
  maxBodyBytes: 16 * 1024,
  maxCommentChars: 500,
} as const;

export const feedbackCategorySchema = z.enum([
  "extraction",
  "reading-clarity",
  "cards",
  "audio",
  "accessibility",
  "communication",
  "general",
]);

export const feedbackContextSchema = z.strictObject({
  surface: z.enum(["reader", "communication", "settings", "privacy", "general"]),
  mode: z.enum(["source", "reading", "cards", "audio"]).optional(),
  language: z.enum(["bn", "en", "und"]).optional(),
  sourceKind: z.enum(["text", "pdf", "image"]).optional(),
  extractionStatus: z.enum(["complete", "partial", "failed"]).optional(),
  adaptationStatus: z
    .enum(["disabled", "not_configured", "complete", "partial", "failed"])
    .optional(),
});

export const feedbackRequestSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  category: feedbackCategorySchema,
  comment: z
    .string()
    .trim()
    .max(FEEDBACK_LIMITS.maxCommentChars)
    .optional(),
  context: feedbackContextSchema,
});

export type FeedbackCategory = z.infer<typeof feedbackCategorySchema>;
export type FeedbackContext = z.infer<typeof feedbackContextSchema>;
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;
