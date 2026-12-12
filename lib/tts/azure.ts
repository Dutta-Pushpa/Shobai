import { TTS_LIMITS } from "@/lib/config";
import type { SpeechLanguage } from "@/types/speech";
import type {
  SpeechProvider,
  SpeechSynthesisInput,
  SpeechSynthesisResult,
} from "@/lib/tts/types";

const DEFAULT_VOICES: Record<SpeechLanguage, string> = {
  bn: "bn-BD-NabanitaNeural",
  en: "en-US-JennyNeural",
};

const LOCALES: Record<SpeechLanguage, string> = {
  bn: "bn-BD",
  en: "en-US",
};

const VOICE_PATTERN = /^[A-Za-z0-9-]+$/;
const REGION_PATTERN = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/;

function configuredValue(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function validVoice(value: string): boolean {
  return VOICE_PATTERN.test(value);
}

function safeEndpoint(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function escapeXml(text: string): string {
  return text
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

function cleanText(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, "")
    .trim();
}

async function readAudioWithLimit(response: Response): Promise<Uint8Array> {
  const declared = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > TTS_LIMITS.maxAudioBytes) {
    throw new Error("Speech provider audio exceeded the size limit.");
  }

  const body = response.body;
  if (!body) {
    const audio = new Uint8Array(await response.arrayBuffer());
    if (audio.byteLength > TTS_LIMITS.maxAudioBytes) {
      throw new Error("Speech provider audio exceeded the size limit.");
    }
    return audio;
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > TTS_LIMITS.maxAudioBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error("Speech provider audio exceeded the size limit.");
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // The stream may already be released after cancellation.
    }
  }

  const audio = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    audio.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return audio;
}

/**
 * Optional Azure Speech text-to-speech adapter. The app remains usable without
 * these variables: the API returns a "not configured" status and the reader
 * can fall back to a voice installed in the browser.
 */
export function getConfiguredSpeechProvider(): SpeechProvider | null {
  const provider = configuredValue("TTS_PROVIDER")?.toLowerCase();
  if (provider !== "azure") return null;

  const apiKey = configuredValue("TTS_API_KEY");
  const region = configuredValue("TTS_REGION");
  if (!apiKey || !region || !REGION_PATTERN.test(region)) return null;

  const defaultEndpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const endpoint = safeEndpoint(configuredValue("TTS_ENDPOINT") ?? defaultEndpoint);
  if (!endpoint) return null;

  const voices: Record<SpeechLanguage, string> = {
    bn: configuredValue("TTS_VOICE_BN") ?? DEFAULT_VOICES.bn,
    en: configuredValue("TTS_VOICE_EN") ?? DEFAULT_VOICES.en,
  };
  const voiceLocalePatterns: Record<SpeechLanguage, RegExp> = {
    bn: /^bn-/i,
    en: /^en-/i,
  };
  if (!validVoice(voices.bn) || !validVoice(voices.en)) return null;
  for (const [language, voice] of Object.entries(voices)) {
    if (!voiceLocalePatterns[language as SpeechLanguage].test(voice)) {
      return null;
    }
  }

  return {
    name: "azure",
    voices,
    async synthesize(input: SpeechSynthesisInput): Promise<SpeechSynthesisResult> {
      const text = cleanText(input.text);
      const voice = voices[input.language];
      const locale = LOCALES[input.language];
      const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${voice}">${escapeXml(
        text,
      )}</voice></speak>`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TTS_LIMITS.timeoutMs);

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Ocp-Apim-Subscription-Key": apiKey,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
            "User-Agent": "shobai-tts",
          },
          body: ssml,
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          await response.body?.cancel().catch(() => undefined);
          throw new Error(`Speech provider returned HTTP ${response.status}.`);
        }

        const declaredType = response.headers.get("content-type") ?? "";
        if (declaredType && !declaredType.toLowerCase().startsWith("audio/")) {
          await response.body?.cancel().catch(() => undefined);
          throw new Error("Speech provider returned a non-audio response.");
        }

        const audio = await readAudioWithLimit(response);
        if (audio.byteLength === 0) {
          throw new Error("Speech provider returned empty audio.");
        }

        return {
          audio,
          contentType: "audio/mpeg",
          voice,
        };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
