import { INPUT_LIMITS, SUPPORTED_FILE_TYPES, type SupportedFileType } from "@/lib/config";
import { AppError } from "@/lib/errors";

export type SniffedType =
  | { kind: "pdf"; mimeType: "application/pdf" }
  | { kind: "image"; mimeType: "image/png" | "image/jpeg" };

type UploadBase = {
  bytes: Uint8Array;
  filename: string;
  byteSize: number;
};

export type ValidatedUpload =
  | (UploadBase & { kind: "pdf"; mimeType: "application/pdf" })
  | (UploadBase & { kind: "image"; mimeType: "image/png" | "image/jpeg" });

const PDF_HEADER = "%PDF-";
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((value, index) => bytes[index] === value);
}

export function sniffFileType(bytes: Uint8Array): SniffedType | null {
  if (startsWith(bytes, PNG_SIGNATURE)) {
    return { kind: "image", mimeType: "image/png" };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { kind: "image", mimeType: "image/jpeg" };
  }
  // The PDF specification permits the header within the first 1024 bytes.
  const headerWindow = bytes.subarray(0, Math.min(bytes.length, 1024));
  const header = Buffer.from(headerWindow).toString("latin1");
  if (header.includes(PDF_HEADER)) {
    return { kind: "pdf", mimeType: "application/pdf" };
  }
  return null;
}

export function sanitizeFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 255);
  return cleaned || "upload";
}

function findSupportedType(extension: string): SupportedFileType | undefined {
  return SUPPORTED_FILE_TYPES.find((type) => type.extension === extension);
}

export function validateUpload(input: {
  filename: string;
  declaredMimeType?: string;
  bytes: Uint8Array;
}): ValidatedUpload {
  const { bytes } = input;
  const filename = sanitizeFilename(input.filename);

  if (bytes.byteLength === 0) {
    throw new AppError("EMPTY_INPUT", {
      nextStep: "Choose a file that contains text, then try again.",
    });
  }
  if (bytes.byteLength > INPUT_LIMITS.maxFileBytes) {
    throw new AppError("FILE_TOO_LARGE");
  }

  const dotIndex = filename.lastIndexOf(".");
  const extension = dotIndex >= 0 ? filename.slice(dotIndex).toLowerCase() : "";
  const supported = findSupportedType(extension);
  if (!supported) {
    throw new AppError("UNSUPPORTED_FILE_TYPE");
  }

  const sniffed = sniffFileType(bytes);
  if (!sniffed) {
    throw new AppError("FILE_TYPE_MISMATCH");
  }

  if (sniffed.kind !== supported.kind || sniffed.mimeType !== supported.mimeType) {
    throw new AppError("FILE_TYPE_MISMATCH");
  }

  const declared = input.declaredMimeType?.trim().toLowerCase() ?? "";
  if (
    declared &&
    declared !== "application/octet-stream" &&
    declared !== sniffed.mimeType
  ) {
    throw new AppError("FILE_TYPE_MISMATCH");
  }

  if (sniffed.kind === "image") {
    const dimensions = readImageDimensions(bytes, sniffed.mimeType);
    if (
      dimensions &&
      dimensions.width * dimensions.height > INPUT_LIMITS.maxImagePixels
    ) {
      throw new AppError("IMAGE_TOO_LARGE");
    }
  }

  if (sniffed.kind === "pdf") {
    return {
      bytes,
      filename,
      mimeType: "application/pdf",
      kind: "pdf",
      byteSize: bytes.byteLength,
    };
  }

  return {
    bytes,
    filename,
    mimeType: sniffed.mimeType,
    kind: "image",
    byteSize: bytes.byteLength,
  };
}

export function readImageDimensions(
  bytes: Uint8Array,
  mimeType: SniffedType["mimeType"],
): { width: number; height: number } | null {
  if (mimeType === "image/png") {
    // PNG: 8-byte signature, 4-byte length, "IHDR", then width and height.
    if (bytes.length < 24) return null;
    const type = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (type !== "IHDR") return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }

  if (mimeType === "image/jpeg") {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      // Skip JPEG 0xFF fill bytes before the marker byte.
      while (offset + 1 < bytes.length && bytes[offset + 1] === 0xff) {
        offset += 1;
      }
      if (offset + 9 >= bytes.length) break;
      const marker = bytes[offset + 1];
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      if (marker === 0x01) {
        // TEM marker carries no length field.
        offset += 2;
        continue;
      }
      if (marker === 0xda) {
        // Start of scan: frame dimensions should already have been read.
        break;
      }
      const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
      if (segmentLength < 2) break;
      const isStartOfFrame =
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc;
      if (isStartOfFrame) {
        const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
        const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
        if (width > 0 && height > 0) return { width, height };
        return null;
      }
      offset += 2 + segmentLength;
    }
  }

  return null;
}
