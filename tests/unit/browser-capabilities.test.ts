import { afterEach, describe, expect, it, vi } from "vitest";
import { isBrowserTranscriptionEnabled } from "@/lib/stt/browser-policy";
import { getTranscriptionCapability } from "@/lib/stt/capability";
import { isSupportedAudioMimeType, normalizeAudioMimeType } from "@/lib/validation/transcribe";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("audio MIME normalisation", () => {
  it("accepts MediaRecorder output with codec parameters", () => {
    expect(isSupportedAudioMimeType("audio/webm;codecs=opus")).toBe(true);
    expect(isSupportedAudioMimeType("audio/ogg; codecs=opus")).toBe(true);
    expect(isSupportedAudioMimeType("audio/mp4")).toBe(true);
  });

  it("maps common aliases to canonical types", () => {
    expect(normalizeAudioMimeType("audio/x-wav")).toBe("audio/wav");
    expect(normalizeAudioMimeType("audio/MP3")).toBe("audio/mpeg");
    expect(normalizeAudioMimeType("audio/x-m4a")).toBe("audio/m4a");
    expect(isSupportedAudioMimeType("video/webm")).toBe(true);
  });

  it("still rejects non-audio types", () => {
    expect(isSupportedAudioMimeType("application/pdf")).toBe(false);
    expect(isSupportedAudioMimeType("")).toBe(false);
  });
});

describe("browser transcription policy", () => {
  it("is on by default and reported as the fallback", () => {
    vi.stubEnv("SHOBAI_BROWSER_TRANSCRIPTION", "");
    vi.stubEnv("GROQ_API_KEY", "");
    expect(isBrowserTranscriptionEnabled()).toBe(true);
    expect(getTranscriptionCapability().fallback).toBe("browser");
  });

  it("can be switched off, and the capability says so", () => {
    vi.stubEnv("SHOBAI_BROWSER_TRANSCRIPTION", "off");
    vi.stubEnv("GROQ_API_KEY", "");
    expect(isBrowserTranscriptionEnabled()).toBe(false);
    expect(getTranscriptionCapability().fallback).toBe("none");
  });
});
