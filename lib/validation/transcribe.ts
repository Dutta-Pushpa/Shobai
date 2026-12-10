import { z } from "zod";
import { STT_LIMITS } from "@/lib/config";

export const contentLanguageWithUndSchema = z.enum(["bn", "en", "und"]);

export const transcribeRequestSchema = z.strictObject({
  language: contentLanguageWithUndSchema,
  sectionId: z.string().max(120).optional(),
});

export type TranscribeRequest = z.infer<typeof transcribeRequestSchema>;

export function isSupportedAudioMimeType(mimeType: string): boolean {
  return STT_LIMITS.supportedAudioMimeTypes.includes(
    mimeType.toLowerCase() as (typeof STT_LIMITS.supportedAudioMimeTypes)[number],
  );
}

export function validateAudioFile(
  file: File,
):
  | { ok: true; duration?: number }
  | {
      ok: false;
      code: "EMPTY_INPUT" | "FILE_TOO_LARGE" | "UNSUPPORTED_FILE_TYPE";
    } {
  if (file.size === 0) {
    return { ok: false, code: "EMPTY_INPUT" };
  }
  if (file.size > STT_LIMITS.maxFileBytes) {
    return { ok: false, code: "FILE_TOO_LARGE" };
  }
  if (!isSupportedAudioMimeType(file.type)) {
    return { ok: false, code: "UNSUPPORTED_FILE_TYPE" };
  }
  return { ok: true };
}

export type AudioContainer = "wav" | "mp3" | "ogg" | "flac" | "webm" | "mp4" | "aac";

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/**
 * Identifies an audio container from its leading bytes so a renamed or
 * mislabelled file cannot reach the provider on its declared MIME type alone.
 */
export function sniffAudioContainer(bytes: Uint8Array): AudioContainer | null {
  if (bytes.length < 12) return null;
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WAVE") return "wav";
  if (ascii(bytes, 0, 4) === "OggS") return "ogg";
  if (ascii(bytes, 0, 4) === "fLaC") return "flac";
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "webm";
  }
  if (ascii(bytes, 4, 4) === "ftyp") return "mp4";
  if (ascii(bytes, 0, 3) === "ID3") return "mp3";
  if (bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0) return "aac";
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return "mp3";
  return null;
}

/**
 * Reads the exact duration of a PCM WAV file from its header. Returns null
 * for other containers, whose duration needs a full demuxer.
 */
export function wavDurationSeconds(bytes: Uint8Array): number | null {
  if (sniffAudioContainer(bytes) !== "wav") return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let byteRate = 0;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const id = ascii(bytes, offset, 4);
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt " && offset + 16 <= bytes.length) {
      byteRate = view.getUint32(offset + 16, true);
    } else if (id === "data") {
      return byteRate > 0 ? size / byteRate : null;
    }
    offset += 8 + size + (size % 2);
  }
  return null;
}
