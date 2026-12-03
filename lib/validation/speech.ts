import { z } from "zod";
import { contentLanguageSchema } from "@/lib/validation/input";

export const speechRequestSchema = z.strictObject({
  language: contentLanguageSchema,
  text: z.string(),
  sectionId: z.string().max(120).optional(),
});

export type SpeechRequest = z.infer<typeof speechRequestSchema>;
