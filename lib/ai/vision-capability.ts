import { getConfiguredVisionProvider } from "@/lib/ai/vision";
import type { VisionCapability } from "@/types/vision";

/**
 * Non-secret vision status. The endpoint URL and API key are never exposed,
 * and AI_TEXT_MODEL is deliberately not used as a fallback.
 */
export function getVisionCapability(): VisionCapability {
  const provider = getConfiguredVisionProvider();
  return provider
    ? { configured: true, provider: provider.name, model: provider.model }
    : { configured: false };
}
