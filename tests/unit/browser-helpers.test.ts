import { afterEach, describe, expect, it, vi } from "vitest";
import { canShare, pastedFile, shareContent } from "@/lib/browser/capabilities";

afterEach(() => {
  vi.unstubAllGlobals();
});

function clipboardWith(file: File): DataTransfer {
  return {
    items: [{ kind: "file", type: file.type, getAsFile: () => file }],
  } as unknown as DataTransfer;
}

describe("pastedFile", () => {
  it("returns a pasted PNG screenshot with a descriptive name", () => {
    const file = pastedFile(clipboardWith(new File(["x"], "image.png", { type: "image/png" })));
    expect(file?.type).toBe("image/png");
    expect(file?.name).toMatch(/^pasted-image-\d+\.png$/);
  });

  it("keeps a real file name and ignores unsupported types", () => {
    expect(pastedFile(clipboardWith(new File(["x"], "notice.pdf", { type: "application/pdf" })))?.name).toBe(
      "notice.pdf",
    );
    expect(pastedFile(clipboardWith(new File(["x"], "a.gif", { type: "image/gif" })))).toBeNull();
    expect(pastedFile(null)).toBeNull();
  });
});

describe("shareContent", () => {
  it("reports unsupported when the Web Share API is missing", async () => {
    vi.stubGlobal("navigator", {});
    expect(canShare({ text: "x" })).toBe(false);
    expect(await shareContent({ text: "x" })).toBe("unsupported");
  });

  it("treats a dismissed share sheet as cancelled, not failed", async () => {
    vi.stubGlobal("navigator", {
      share: vi.fn().mockRejectedValue(new DOMException("dismissed", "AbortError")),
    });
    expect(await shareContent({ text: "x" })).toBe("cancelled");
  });
});
