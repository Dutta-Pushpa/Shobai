import { getConfiguredAiProvider } from "@/lib/ai/openai-compatible";
import type { AiCapability } from "@/types/ai";

/**
 * Returns non-secret configuration information for the optional AI adapter.
 * The provider URL and API key are never included.
 */
export function getAiCapability(): AiCapability {
  const provider = getConfiguredAiProvider();
  return provider
    ? {
        configured: true,
        provider: provider.name,
        model: provider.model,
      }
    : { configured: false };
}
