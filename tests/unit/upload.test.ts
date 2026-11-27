import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INPUT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import {
  readImageDimensions,
  sniffFileType,
  validateUpload,
} from "@/lib/security/upload";

function fixture(name: string): Uint8Array {
  return new Uint8Array(readFileSync(path.join(process.cwd(), "tests", "fixtures", name)));
}

function expectAppError(callback: () => unknown, code: string): void {
  try {
    callback();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    return;
  }
  throw new Error(`Expected AppError with code ${code}`);
}

describe("sniffFileType", () => {
  it("detects PDF, PNG, and JPEG content from bytes", () => {
    expect(sniffFileType(fixture("text.pdf"))).toEqual({
      kind: "pdf",
      mimeType: "application/pdf",
    });
    expect(sniffFileType(fixture("english.png"))).toEqual({
      kind: "image",
      mimeType: "image/png",
    });
    expect(sniffFileType(fixture("english.jpg"))).toEqual({
      kind: "image",
      mimeType: "image/jpeg",
    });
  });

  it("returns null for unknown bytes", () => {
    expect(sniffFileType(new Uint8Array([1, 2, 3, 4]))).toBeNull();
  });
});

describe("validateUpload", () => {
  it("accepts a valid PDF", () => {
    const upload = validateUpload({
      filename: "text.pdf",
      declaredMimeType: "application/pdf",
      bytes: fixture("text.pdf"),
    });

    expect(upload.kind).toBe("pdf");
    expect(upload.mimeType).toBe("application/pdf");
    expect(upload.byteSize).toBeGreaterThan(0);
  });

  it("accepts a valid PNG and reads its dimensions", () => {
    const bytes = fixture("english.png");
    const upload = validateUpload({
      filename: "english.png",
      declaredMimeType: "image/png",
      bytes,
    });

    expect(upload.kind).toBe("image");
    expect(readImageDimensions(bytes, "image/png")).toEqual({
      width: 900,
      height: 240,
    });
  });

  it("reads JPEG dimensions", () => {
    const bytes = fixture("english.jpg");
    expect(readImageDimensions(bytes, "image/jpeg")).toEqual({
      width: 900,
      height: 240,
    });
  });

  it("rejects a file whose content does not match its extension", () => {
    expectAppError(
      () =>
        validateUpload({
          filename: "not-an-image.png",
          declaredMimeType: "image/png",
          bytes: fixture("text.pdf"),
        }),
      "FILE_TYPE_MISMATCH",
    );
  });

  it("rejects a declared MIME type that contradicts the content", () => {
    expectAppError(
      () =>
        validateUpload({
          filename: "text.pdf",
          declaredMimeType: "image/png",
          bytes: fixture("text.pdf"),
        }),
      "FILE_TYPE_MISMATCH",
    );
  });

  it("rejects unsupported extensions even when the bytes are supported", () => {
    expectAppError(
      () =>
        validateUpload({
          filename: "notes.gif",
          bytes: fixture("english.png"),
        }),
      "UNSUPPORTED_FILE_TYPE",
    );
  });

  it("rejects empty files", () => {
    expectAppError(
      () =>
        validateUpload({
          filename: "empty.pdf",
          bytes: new Uint8Array(),
        }),
      "EMPTY_INPUT",
    );
  });

  it("rejects files over the byte limit", () => {
    expectAppError(
      () =>
        validateUpload({
          filename: "large.pdf",
          bytes: new Uint8Array(INPUT_LIMITS.maxFileBytes + 1),
        }),
      "FILE_TOO_LARGE",
    );
  });

  it("rejects images over the pixel limit", () => {
    const bytes = Buffer.alloc(33);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0);
    bytes.writeUInt32BE(13, 8);
    bytes.write("IHDR", 12, "latin1");
    bytes.writeUInt32BE(10_000, 16);
    bytes.writeUInt32BE(10_000, 20);

    expectAppError(
      () =>
        validateUpload({
          filename: "huge.png",
          declaredMimeType: "image/png",
          bytes: new Uint8Array(bytes),
        }),
      "IMAGE_TOO_LARGE",
    );
  });

  it("sanitizes path separators and control characters from filenames", () => {
    const upload = validateUpload({
      filename: "..\\folder/\u0000text.pdf",
      bytes: fixture("text.pdf"),
    });

    expect(upload.filename).toBe("text.pdf");
  });
});
