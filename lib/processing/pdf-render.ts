import { INPUT_LIMITS } from "@/lib/config";

/**
 * Chooses a render width that keeps a scanned PDF page under both the normal
 * OCR width and the decoded-pixel cap. A malicious or unusual page with an
 * extreme aspect ratio must not be allowed to allocate an unbounded canvas.
 */
export function calculateOcrRenderWidth(
  viewportWidth: number,
  viewportHeight: number,
): number {
  if (
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return INPUT_LIMITS.ocrRenderWidth;
  }

  const widthScale = INPUT_LIMITS.ocrRenderWidth / viewportWidth;
  const pixelScale = Math.sqrt(
    INPUT_LIMITS.ocrRenderMaxPixels /
      (viewportWidth * viewportHeight),
  );
  const scale = Math.min(widthScale, pixelScale);
  return Math.max(1, Math.floor(viewportWidth * scale));
}
