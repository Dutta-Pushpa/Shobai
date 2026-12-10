import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import {
  getBrowserWhisperProvider,
  isBrowserSupported,
} from "@/lib/stt/browser-whisper";

const audio = new Blob([new ArrayBuffer(16)], { type: "audio/wav" });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("browser Whisper provider", () => {
  it("returns an English-only provider named browser", () => {
    const provider = getBrowserWhisperProvider();
    expect(provider.name).toBe("browser");
    // Bangla is excluded on-device after the spike showed unusable output.
    expect(provider.languages).toEqual(["en"]);
  });

  it("reports unsupported in a Node test environment", () => {
    expect(isBrowserSupported()).toBe(false);
  });

  it("rejects transcription when the browser cannot run a worker", async () => {
    const provider = getBrowserWhisperProvider();
    await expect(
      provider.transcribe({ audio, duration: 1, language: "en" }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
