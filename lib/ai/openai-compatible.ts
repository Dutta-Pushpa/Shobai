import { AI_LIMITS } from "@/lib/config";
import {
  ADAPTATION_JSON_SCHEMA,
  PROMPT_VERSION,
  SYSTEM_PROMPT,
  buildUserMessage,
} from "@/lib/ai/prompts";
import {
  ProviderCallError,
  type AdaptationInput,
  type AdaptationProvider,
} from "@/lib/ai/types";



export function configuredValue(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

export function configuredHttpsUrl(name: string): string | null {
  const value = configuredValue(name);
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function readResponseTextWithLimit(
  response: Response,
  maxBytes: number,
): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error("AI provider response exceeded the size limit.");
  }

  const body = response.body;
  if (!body) {
    const text = await response.text();
    if (text.length > maxBytes) {
      throw new Error("AI provider response exceeded the size limit.");
    }
    return text;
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
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error("AI provider response exceeded the size limit.");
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

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export function parseProviderContent(content: unknown): unknown {
  if (typeof content === "object" && content !== null) return content;
  if (typeof content !== "string") {
    throw new Error("AI provider returned no text content.");
  }

  const trimmed = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    // Some models add a sentence around the JSON. Take the outermost object
    // and still parse it strictly; the zod schema validates the shape.
    const first = trimmed.indexOf("{");
    const last = trimmed.lastIndexOf("}");
    if (first < 0 || last <= first) throw new Error("AI provider returned no JSON object.");
    return JSON.parse(trimmed.slice(first, last + 1)) as unknown;
  }
}

export function getConfiguredAiProvider(): AdaptationProvider | null {
  const url = configuredHttpsUrl("AI_API_URL");
  const apiKey = configuredValue("AI_API_KEY");
  const model = configuredValue("AI_MODEL");
  if (!url || !apiKey || !model) return null;

  const jsonMode = (process.env.AI_JSON_MODE?.trim().toLowerCase() ?? "json") as string;
  const responseFormat =
    jsonMode === "off"
      ? {}
      : jsonMode === "schema"
        ? { response_format: { type: "json_schema", json_schema: ADAPTATION_JSON_SCHEMA } }
        : { response_format: { type: "json_object" } };

  return {
    name: "openai-compatible",
    model,
    promptVersion: PROMPT_VERSION,
    async adapt(input: AdaptationInput): Promise<unknown> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), AI_LIMITS.timeoutMs);

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            authorization: `Bearer ${apiKey}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            ...responseFormat,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: buildUserMessage(input) },
            ],
          }),
          signal: controller.signal,
          cache: "no-store",
        }).catch((error: unknown) => {
          throw new ProviderCallError(
            error instanceof Error && error.name === "AbortError"
              ? "AI provider timed out."
              : "AI provider could not be reached.",
            true,
          );
        });

        if (!response.ok) {
          // Drain a bounded amount so the connection can close without keeping
          // a very large error body in memory.
          await response.body?.cancel().catch(() => undefined);
          const retryAfter = Number(response.headers.get("retry-after"));
          throw new ProviderCallError(
            `AI provider returned HTTP ${response.status}.`,
            response.status === 429 || response.status >= 500,
            Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : undefined,
          );
        }
        const responseContentType = response.headers.get("content-type") ?? "";
        if (!responseContentType.toLowerCase().includes("application/json")) {
          await response.body?.cancel().catch(() => undefined);
          throw new Error("AI provider returned a non-JSON response.");
        }
        const raw = await readResponseTextWithLimit(
          response,
          AI_LIMITS.maxResponseChars,
        );

        const payload = JSON.parse(raw) as {
          choices?: Array<{ message?: { content?: unknown } }>;
        };
        const content = payload.choices?.[0]?.message?.content;
        return parseProviderContent(content);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
