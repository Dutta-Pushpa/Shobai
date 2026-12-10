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

export const feedbackKindSchema = z.enum([
  "rating",
  "suggestion",
  "bug",
  "feature",
  "survey",
]);

/**
 * Non-identifying environment details a user may attach to a bug report. The
 * client shows exactly these values and lets the user untick them.
 */
export const feedbackEnvironmentSchema = z.strictObject({
  page: z.string().regex(/^\/[a-z/-]{0,40}$/),
  browser: z.enum(["chrome", "edge", "firefox", "safari", "samsung", "other"]),
  viewport: z.enum(["mobile", "tablet", "desktop"]),
  uiLanguage: z.enum(["bn", "en"]),
});

export const feedbackRequestSchema = z
  .strictObject({
    kind: feedbackKindSchema.default("rating"),
    rating: z.number().int().min(1).max(5).optional(),
    category: feedbackCategorySchema,
    comment: z
      .string()
      .trim()
      .max(FEEDBACK_LIMITS.maxCommentChars)
      .optional(),
    context: feedbackContextSchema,
    environment: feedbackEnvironmentSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if ((value.kind === "rating" || value.kind === "survey") && !value.rating) {
      ctx.addIssue({ code: "custom", path: ["rating"], message: "Rating required." });
    }
    if (
      (value.kind === "bug" || value.kind === "feature" || value.kind === "suggestion") &&
      !value.comment
    ) {
      ctx.addIssue({ code: "custom", path: ["comment"], message: "Description required." });
    }
  });

export type FeedbackCategory = z.infer<typeof feedbackCategorySchema>;
export type FeedbackContext = z.infer<typeof feedbackContextSchema>;
export type FeedbackKind = z.infer<typeof feedbackKindSchema>;
export type FeedbackEnvironment = z.infer<typeof feedbackEnvironmentSchema>;
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;
