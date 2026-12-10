import { getConfiguredTranscriptionProvider } from "@/lib/stt/groq";
import type { TranscriptionCapability } from "@/types/speech";

/**
 * Returns non-secret configuration information for the optional transcription
 * providers. The Groq API key is never included.
 */
export function getTranscriptionCapability(): TranscriptionCapability {
  const provider = getConfiguredTranscriptionProvider();
  return provider
    ? {
        configured: true,
        provider: provider.name,
        fallback: "browser",
      }
    : { configured: false, fallback: "browser" };
}
