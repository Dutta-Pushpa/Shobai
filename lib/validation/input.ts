import { z } from "zod";
import { INPUT_LIMITS } from "@/lib/config";

export const contentLanguageSchema = z.enum(["bn", "en"]);
export const readingLevelSchema = z.enum(["simple", "very-simple"]);

export const textRequestSchema = z.strictObject({
  kind: z.literal("text"),
  text: z.string(),
  language: contentLanguageSchema,
  title: z.string().max(INPUT_LIMITS.maxTitleChars).optional(),
  adapt: z.boolean().optional().default(false),
  readingLevel: readingLevelSchema.optional(),
});

export type TextRequest = z.infer<typeof textRequestSchema>;

export const preferencesSchema = z.strictObject({
  language: z.enum(["bn", "en"]),
  defaultMode: z.enum(["audio-first", "simplified-reading", "visual-cards"]),
  largerText: z.boolean(),
  increasedSpacing: z.boolean(),
  highContrast: z.boolean(),
  reducedClutter: z.boolean(),
  imageDescriptions: z.boolean(),
  captions: z.boolean(),
  keyboardFirst: z.boolean(),
  reducedMotion: z.boolean().default(false),
  // Older stored preferences have no theme; default keeps them valid.
  theme: z.enum(["system", "light", "dark"]).default("system"),
  readingLevel: readingLevelSchema.default("simple"),
});
