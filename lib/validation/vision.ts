import { z } from "zod";

const MAX_SUMMARY_CHARS = 4_000;
const MAX_DETAIL_CHARS = 1_500;
const MAX_EQUATION_CHARS = 500;
const MAX_LABEL_CHARS = 200;

/**
 * Shape returned by the optional vision provider. The model output is
 * untrusted: every field is bounded and the shape is strict, so unexpected
 * keys cannot smuggle content into the rendered description.
 */
export const visionResponseSchema = z.strictObject({
  summary: z.string().trim().min(1).max(MAX_SUMMARY_CHARS),
  details: z.array(z.string().trim().min(1).max(MAX_DETAIL_CHARS)).max(12),
  equations: z
    .array(
      z.strictObject({
        expression: z.string().trim().min(1).max(MAX_EQUATION_CHARS),
        spoken: z.string().trim().min(1).max(MAX_DETAIL_CHARS),
      }),
    )
    .max(8),
  labels: z.array(z.string().trim().min(1).max(MAX_LABEL_CHARS)).max(30),
  uncertainties: z.array(z.string().trim().min(1).max(MAX_DETAIL_CHARS)).max(10),
});

export type VisionResponse = z.infer<typeof visionResponseSchema>;
