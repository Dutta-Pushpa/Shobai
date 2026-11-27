import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INPUT_LIMITS } from "@/lib/config";

vi.mock("@/lib/processing/pdf", () => ({
  buildPdfDocument: () => new Promise(() => {}),
}));

import { extractFromFile } from "@/lib/processing";

describe("extraction timeout", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("rejects a stalled file extraction with TIMEOUT", async () => {
    vi.useFakeTimers();
    const bytes = new Uint8Array(
      readFileSync(path.join(process.cwd(), "tests", "fixtures", "text.pdf")),
    );

    const extraction = extractFromFile({
      bytes,
      filename: "text.pdf",
      declaredMimeType: "application/pdf",
      language: "en",
    });
    const assertion = expect(extraction).rejects.toMatchObject({
      code: "TIMEOUT",
    });

    await vi.advanceTimersByTimeAsync(INPUT_LIMITS.extractionTimeoutMs + 1);
    await assertion;
  });
});
