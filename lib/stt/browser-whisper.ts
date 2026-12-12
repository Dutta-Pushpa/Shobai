import { AppError } from "@/lib/errors";
import { STT_LIMITS } from "@/lib/config";
import type {
  TranscriptionInput,
  TranscriptionLanguage,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/types/speech";

const WORKER_URL = new URL("./whisper.worker.ts", import.meta.url);
const DEFAULT_MODEL = "tiny" as const;
const DEFAULT_BACKEND = "auto" as const;

type WorkerResult = {
  type: "result";
  text: string;
  chunks: Array<{ timestamp: [number, number | null]; text: string }>;
  loadMs: number;
  inferenceMs: number;
  totalMs: number;
  device: "webgpu" | "wasm";
  model: string;
};

type WorkerError = {
  type: "error";
  message: string;
};

/** Reports whether this browser can run an in-browser Whisper worker. */
export function isBrowserSupported(): boolean {
  if (typeof window === "undefined") return false;
  const AudioContextConstructor =
    (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext;
  return typeof AudioContextConstructor !== "undefined" && typeof Worker !== "undefined";
}

async function decodeAudioToMono(
  blob: Blob,
): Promise<{ audio: Float32Array; duration: number }> {
  const AudioContextConstructor =
    (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
    (window as unknown as {
      webkitAudioContext?: typeof AudioContext;
    }).webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error("This browser does not provide the Web Audio API.");
  }

  const context = new AudioContextConstructor({ sampleRate: STT_LIMITS.sampleRate });
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = await context.decodeAudioData(arrayBuffer);
    if (buffer.duration > STT_LIMITS.maxDurationSeconds) {
      throw new AppError("TRANSCRIPTION_TOO_LARGE");
    }

    const length = buffer.length;
    const mono = new Float32Array(length);
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        mono[index] += data[index] / buffer.numberOfChannels;
      }
    }

    if (Math.abs(buffer.sampleRate - STT_LIMITS.sampleRate) < 1) {
      return { audio: mono, duration: buffer.duration };
    }

    const offline = new OfflineAudioContext(
      1,
      Math.ceil(buffer.duration * STT_LIMITS.sampleRate),
      STT_LIMITS.sampleRate,
    );
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    return {
      audio: new Float32Array(rendered.getChannelData(0)),
      duration: rendered.duration,
    };
  } finally {
    await context.close();
  }
}

/** On-device Whisper is only offered for English (experimental). */
export function supportsBrowserLanguage(language: TranscriptionLanguage): boolean {
  return language === "en";
}

export function getBrowserWhisperProvider(): TranscriptionProvider {
  return {
    name: "browser",
    // Bangla is deliberately excluded: the Dec 2026 spike produced wrong-script
    // or hallucinated output for Bangla at every browser model size.
    languages: ["en"],
    async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
      if (!isBrowserSupported()) {
        throw new AppError("TRANSCRIPTION_FAILED", {
          cause: new Error("This browser cannot run an in-browser transcription worker."),
        });
      }
      if (!supportsBrowserLanguage(input.language)) {
        throw new AppError("TRANSCRIPTION_FAILED", {
          nextStep:
            "On-device transcription only supports English. Paste the text, or upload a PDF or image instead.",
        });
      }
      const decoded = await decodeAudioToMono(input.audio);
      const worker = new Worker(WORKER_URL, { type: "module" });

      return new Promise<TranscriptionResult>((resolve, reject) => {
        let settled = false;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const cleanup = () => {
          if (settled) return;
          settled = true;
          if (timeoutId !== null) clearTimeout(timeoutId);
          worker.onmessage = null;
          worker.onerror = null;
          worker.onmessageerror = null;
          worker.terminate();
        };

        timeoutId = setTimeout(() => {
          cleanup();
          reject(new AppError("TRANSCRIPTION_TIMEOUT"));
        }, STT_LIMITS.timeoutMs);

        worker.onmessage = (event: MessageEvent<WorkerResult | WorkerError>) => {
          const payload = event.data;
          if (payload.type === "result") {
            cleanup();
            resolve({
              text: payload.text,
              chunks: payload.chunks,
              language: input.language,
              duration: decoded.duration,
              model: payload.model,
              device: "browser",
              loadMs: payload.loadMs,
              inferenceMs: payload.inferenceMs,
              totalMs: payload.totalMs,
            });
          } else if (payload.type === "error") {
            cleanup();
            reject(
              new AppError("TRANSCRIPTION_FAILED", {
                cause: new Error(payload.message),
              }),
            );
          }
        };

        worker.onerror = (event: ErrorEvent) => {
          cleanup();
          reject(
            new AppError("TRANSCRIPTION_FAILED", {
              cause: event.error ?? new Error("The transcription worker failed."),
            }),
          );
        };

        worker.onmessageerror = () => {
          cleanup();
          reject(
            new AppError("TRANSCRIPTION_FAILED", {
              cause: new Error("The transcription worker returned an unreadable message."),
            }),
          );
        };

        worker.postMessage(
          {
            type: "transcribe",
            audio: decoded.audio,
            duration: decoded.duration,
            model: DEFAULT_MODEL,
            backend: DEFAULT_BACKEND,
            language: input.language,
          },
          [decoded.audio.buffer],
        );
      });
    },
  };
}
