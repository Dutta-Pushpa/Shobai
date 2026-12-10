import { STT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import type {
  TranscriptionInput,
  TranscriptionLanguage,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/types/speech";

const GROQ_API_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";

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
      formData.set("file", input.audio, "audio.wav");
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
        throw new AppError("TRANSCRIPTION_TIMEOUT", { cause: error });
      }
      const loadMs = performance.now() - loadStartedAt;

      if (!response.ok) {
        throw new AppError("TRANSCRIPTION_PROVIDER_ERROR");
      }

      const payload = (await response.json()) as {
        text?: string;
        language?: string;
        duration?: number;
        segments?: Array<{ start: number; end: number; text: string }>;
      };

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
        language: (payload.language ?? input.language) as TranscriptionLanguage,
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
