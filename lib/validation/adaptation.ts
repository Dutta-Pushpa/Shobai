import { z } from "zod";
import { AI_LIMITS, INPUT_LIMITS } from "@/lib/config";

const adaptedSectionSchema = z.strictObject({
  id: z.string().min(1).max(120),
  simpleText: z.string().trim().min(1).max(INPUT_LIMITS.maxSectionChars).optional(),
  keyPoints: z
    .array(z.string().min(1).max(1_000))
    .max(AI_LIMITS.maxKeyPoints)
    .optional(),
  definitions: z
    .array(
      z.strictObject({
        term: z.string().min(1).max(300),
        explanation: z.string().min(1).max(2_000),
      }),
    )
    .max(AI_LIMITS.maxDefinitions)
    .optional(),
  uncertainties: z
    .array(z.string().min(1).max(1_000))
    .max(AI_LIMITS.maxUncertainties)
    .optional(),
});

export const adaptationResponseSchema = z.strictObject({
  sections: z.array(adaptedSectionSchema).min(1).max(AI_LIMITS.maxSections),
});

export type AdaptationResponse = z.infer<typeof adaptationResponseSchema>;
