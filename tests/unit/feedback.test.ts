import { describe, expect, it } from "vitest";
import {
  FEEDBACK_LIMITS,
  feedbackRequestSchema,
} from "@/lib/validation/feedback";

describe("feedbackRequestSchema", () => {
  it("accepts a valid non-identifying feedback payload", () => {
    const parsed = feedbackRequestSchema.safeParse({
      rating: 5,
      category: "reading-clarity",
      comment: "  Clear layout and easy to switch views.  ",
      context: {
        surface: "reader",
        mode: "reading",
        language: "bn",
        sourceKind: "pdf",
        extractionStatus: "complete",
        adaptationStatus: "not_configured",
      },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.comment).toBe(
        "Clear layout and easy to switch views.",
      );
    }
  });

  it("rejects out-of-range ratings and oversized comments", () => {
    const badRating = feedbackRequestSchema.safeParse({
      rating: 6,
      category: "general",
      context: { surface: "privacy" },
    });
    expect(badRating.success).toBe(false);

    const longComment = feedbackRequestSchema.safeParse({
      rating: 4,
      category: "general",
      comment: "a".repeat(FEEDBACK_LIMITS.maxCommentChars + 1),
      context: { surface: "privacy" },
    });
    expect(longComment.success).toBe(false);
  });

  it("rejects unknown fields so document text or PII cannot be attached", () => {
    const withExtra = feedbackRequestSchema.safeParse({
      rating: 4,
      category: "extraction",
      originalText: "Sensitive text",
      context: { surface: "reader" },
    });
    expect(withExtra.success).toBe(false);

    const withExtraContext = feedbackRequestSchema.safeParse({
      rating: 4,
      category: "extraction",
      context: { surface: "reader", filename: "secret.pdf" },
    });
    expect(withExtraContext.success).toBe(false);
  });
});
