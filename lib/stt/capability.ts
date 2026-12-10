import { getConfiguredTranscriptionProvider } from "@/lib/stt/groq";
import { isBrowserTranscriptionEnabled } from "@/lib/stt/browser-policy";
import type { TranscriptionCapability } from "@/types/speech";

/**
 * Returns non-secret configuration information for the optional transcription
 * providers. The Groq API key is never included.
 */
export function getTranscriptionCapability(): TranscriptionCapability {
  const provider = getConfiguredTranscriptionProvider();
  const fallback = isBrowserTranscriptionEnabled() ? "browser" : "none";
  return provider
    ? {
        configured: true,
        provider: provider.name,
        fallback,
      }
    : { configured: false, fallback };
}
