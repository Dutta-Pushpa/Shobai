import { describe, expect, it } from "vitest";
import { INPUT_LIMITS } from "@/lib/config";
import { calculateOcrRenderWidth } from "@/lib/processing/pdf-render";

describe("calculateOcrRenderWidth", () => {
  it("keeps ordinary pages at the normal OCR width", () => {
    expect(calculateOcrRenderWidth(612, 792)).toBe(
      INPUT_LIMITS.ocrRenderWidth,
    );
  });

  it("reduces the width of an extreme aspect ratio to respect the pixel cap", () => {
    const sourceWidth = 100;
    const sourceHeight = 100_000;
    const width = calculateOcrRenderWidth(sourceWidth, sourceHeight);
    const height = width * (sourceHeight / sourceWidth);

    expect(width).toBeLessThan(INPUT_LIMITS.ocrRenderWidth);
    expect(width * height).toBeLessThanOrEqual(
      INPUT_LIMITS.ocrRenderMaxPixels,
    );
  });

  it("falls back to the normal width for invalid dimensions", () => {
    expect(calculateOcrRenderWidth(Number.NaN, 800)).toBe(
      INPUT_LIMITS.ocrRenderWidth,
    );
    expect(calculateOcrRenderWidth(0, 800)).toBe(
      INPUT_LIMITS.ocrRenderWidth,
    );
  });
});
