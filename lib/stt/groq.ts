import { z } from "zod";
import { readResponseTextWithLimit } from "@/lib/ai/openai-compatible";
import { STT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import { audioExtensionForMimeType } from "@/lib/validation/transcribe";
import type {
  TranscriptionInput,
  TranscriptionLanguage,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/types/speech";

const GROQ_API_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";
const MAX_GROQ_RESPONSE_BYTES = 1_000_000;

const groqResponseSchema = z.object({
  text: z.string().optional(),
  language: z.string().optional(),
  duration: z.number().finite().nonnegative().optional(),
  segments: z
    .array(
      z.object({
        start: z.number().finite().nonnegative(),
        end: z.number().finite().nonnegative().nullable().optional(),
        text: z.string(),
      }),
    )
    .optional(),
});

function normalizeProviderLanguage(
  raw: string | undefined,
  fallback: TranscriptionLanguage,
): TranscriptionLanguage {
  if (!raw) return fallback;
  const lower = raw.trim().toLowerCase();
  if (lower === "bn" || lower === "bengali" || lower === "bangla") return "bn";
  if (lower === "en" || lower === "english") return "en";
  return fallback;
}

function configuredValue(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

/**
 * Optional Groq Whisper transcription provider. Returns `null` when
 * `GROQ_API_KEY` is not configured so the reader can fall back to the browser.
 *
 * Groq's audio transcription endpoint accepts the audio file directly, so the
 * client-supplied blob is forwarded without re-encoding.
 */
export function getConfiguredTranscriptionProvider():
  | TranscriptionProvider
  | null {
  const apiKey = configuredValue("GROQ_API_KEY");
  if (!apiKey) return null;

  return {
    name: "groq",
    languages: ["bn", "en", "und"],
    async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
      const startedAt = performance.now();

      const formData = new FormData();
      const extension = audioExtensionForMimeType(input.audio.type);
      formData.set("file", input.audio, `audio.${extension}`);
      formData.set("model", STT_LIMITS.groqModel);
      if (input.language !== "und") {
        formData.set("language", input.language);
      }
      formData.set("response_format", "verbose_json");
      formData.set("timestamp_granularities", JSON.stringify(["segment"]));

      const loadStartedAt = performance.now();
      let response: Response;
      try {
        response = await fetch(GROQ_API_URL, {
          method: "POST",
          headers: {
            authorization: `Bearer ${apiKey}`,
          },
          body: formData,
          signal: AbortSignal.timeout(STT_LIMITS.timeoutMs),
        });
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError")
        ) {
          throw new AppError("TRANSCRIPTION_TIMEOUT", { cause: error });
        }
        throw new AppError("TRANSCRIPTION_PROVIDER_ERROR", { cause: error });
      }
      const loadMs = performance.now() - loadStartedAt;

      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new AppError("TRANSCRIPTION_PROVIDER_ERROR");
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        await response.body?.cancel().catch(() => undefined);
        throw new AppError("TRANSCRIPTION_PROVIDER_ERROR");
      }

      let rawJson: unknown;
      try {
        const bodyText = await readResponseTextWithLimit(
          response,
          MAX_GROQ_RESPONSE_BYTES,
        );
        rawJson = JSON.parse(bodyText) as unknown;
      } catch (error) {
        throw new AppError("TRANSCRIPTION_PROVIDER_ERROR", { cause: error });
      }

      const parsed = groqResponseSchema.safeParse(rawJson);
      if (!parsed.success) {
        throw new AppError("TRANSCRIPTION_PROVIDER_ERROR");
      }
      const payload = parsed.data;

      const text = payload.text ?? "";
      const chunks = (payload.segments ?? [])
        .map((segment) => ({
          timestamp: [segment.start, segment.end ?? null] as [
            number,
            number | null,
          ],
          text: segment.text,
        }))
        .filter((chunk) => chunk.text.trim());

      if (chunks.length === 0 && text) {
        chunks.push({
          timestamp: [0, input.duration ?? null],
          text,
        });
      }

      const inferenceMs = performance.now() - startedAt - loadMs;

      return {
        text,
        chunks,
        language: normalizeProviderLanguage(payload.language, input.language),
        duration: payload.duration ?? input.duration,
        model: STT_LIMITS.groqModel,
        device: "groq",
        loadMs,
        inferenceMs,
        totalMs: performance.now() - startedAt,
      };
    },
  };
}
