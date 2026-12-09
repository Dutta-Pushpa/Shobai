import { getConfiguredSpeechProvider } from "@/lib/tts/azure";
import type { SpeechCapability } from "@/types/speech";

/**
 * Returns non-secret configuration information for the optional speech
 * adapter. The provider endpoint and API key are never included.
 */
export function getSpeechCapability(): SpeechCapability {
  const provider = getConfiguredSpeechProvider();
  return provider
    ? {
        configured: true,
        provider: provider.name,
        voices: provider.voices,
      }
    : { configured: false };
}
