import { describe, expect, it } from "vitest";
import { sniffAudioContainer, wavDurationSeconds } from "@/lib/validation/transcribe";

function bytes(...parts: Array<string | number[]>): Uint8Array {
  const out: number[] = [];
  for (const part of parts) {
    if (typeof part === "string") for (const c of part) out.push(c.charCodeAt(0));
    else out.push(...part);
  }
  while (out.length < 16) out.push(0);
  return new Uint8Array(out);
}

describe("audio signature sniffing", () => {
  it.each([
    ["wav", bytes("RIFF", [0, 0, 0, 0], "WAVE")],
    ["ogg", bytes("OggS")],
    ["flac", bytes("fLaC")],
    ["webm", bytes([0x1a, 0x45, 0xdf, 0xa3])],
    ["mp4", bytes([0, 0, 0, 0x20], "ftypM4A ")],
    ["mp3", bytes("ID3")],
    ["mp3", bytes([0xff, 0xfb])],
    ["aac", bytes([0xff, 0xf1])],
  ])("detects %s", (expected, input) => {
    expect(sniffAudioContainer(input)).toBe(expected);
  });

  it("rejects non-audio content", () => {
    expect(sniffAudioContainer(bytes("%PDF-1.7"))).toBeNull();
    expect(sniffAudioContainer(new Uint8Array(4))).toBeNull();
  });

  it("returns null duration for non-WAV", () => {
    expect(wavDurationSeconds(bytes("OggS"))).toBeNull();
  });
});
