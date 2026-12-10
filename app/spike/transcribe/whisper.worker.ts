import { env, pipeline } from "@huggingface/transformers";

type ModelSize = "tiny" | "base" | "small";
type Backend = "auto" | "webgpu" | "wasm";
type Language = "auto" | "bn" | "en";

type IncomingMessage = {
  type: "transcribe";
  audio: Float32Array;
  duration: number;
  model: ModelSize;
  backend: Backend;
  language: Language;
};

type ProgressItem = {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
};

type TranscriptChunk = {
  timestamp: [number, number | null];
  text: string;
};

type TranscriptionResult = {
  text: string;
  chunks?: TranscriptChunk[];
};

type Transcriber = (
  audio: Float32Array,
  options: Record<string, unknown>,
) => Promise<TranscriptionResult>;

type WorkerScope = {
  postMessage: (message: unknown) => void;
  onmessage: ((event: MessageEvent<IncomingMessage>) => void) | null;
};

const scope = self as unknown as WorkerScope;

const MODEL_IDS: Record<ModelSize, string> = {
  tiny: "onnx-community/whisper-tiny",
  base: "onnx-community/whisper-base",
  small: "onnx-community/whisper-small",
};

const LANGUAGE_NAMES: Record<Exclude<Language, "auto">, string> = {
  bn: "bengali",
  en: "english",
};

env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = true;

let transcriber: Transcriber | null = null;
let loadedKey = "";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function effectiveBackend(requested: Backend): Exclude<Backend, "auto"> {
  if (requested !== "auto") return requested;
  return "gpu" in navigator ? "webgpu" : "wasm";
}

async function loadTranscriber(
  model: ModelSize,
  backend: Exclude<Backend, "auto">,
): Promise<Transcriber> {
  const key = `${model}:${backend}`;
  if (transcriber && loadedKey === key) return transcriber;

  const modelId = MODEL_IDS[model];
  scope.postMessage({
    type: "status",
    phase: "loading",
    message: `Loading ${model} with ${backend.toUpperCase()}. The model is cached after the first download.`,
  });

  const next = (await pipeline("automatic-speech-recognition", modelId, {
    device: backend,
    dtype: backend === "webgpu" ? "fp32" : "q8",
    progress_callback: (item: ProgressItem) => {
      if (item.status !== "progress" || typeof item.progress !== "number") {
        return;
      }
      scope.postMessage({
        type: "download",
        file: item.file ?? "model",
        progress: item.progress,
        loaded: item.loaded,
        total: item.total,
      });
    },
  })) as unknown as Transcriber;

  transcriber = next;
  loadedKey = key;
  return next;
}

async function transcribe(message: IncomingMessage): Promise<void> {
  const requested = effectiveBackend(message.backend);
  let backend: Exclude<Backend, "auto"> = requested;
  const startedAt = performance.now();
  let loadMs = 0;

  try {
    let transcriberInstance: Transcriber;
    try {
      const loadStartedAt = performance.now();
      transcriberInstance = await loadTranscriber(message.model, backend);
      loadMs = performance.now() - loadStartedAt;
    } catch (error) {
      if (message.backend !== "auto" || backend !== "webgpu") throw error;
      // WebGPU can be advertised but unavailable for a specific adapter or
      // model. Fall back to CPU so the spike still produces a result.
      backend = "wasm";
      transcriber = null;
      loadedKey = "";
      scope.postMessage({
        type: "status",
        phase: "loading",
        message: `WebGPU failed (${errorMessage(error)}). Falling back to WASM.`,
      });
      const loadStartedAt = performance.now();
      transcriberInstance = await loadTranscriber(message.model, backend);
      loadMs = performance.now() - loadStartedAt;
    }

    scope.postMessage({
      type: "status",
      phase: "transcribing",
      message: `Transcribing ${Math.round(message.duration)} seconds of audio locally.`,
    });

    const inferenceStartedAt = performance.now();
    const output = await transcriberInstance(message.audio, {
      task: "transcribe",
      language:
        message.language === "auto"
          ? undefined
          : LANGUAGE_NAMES[message.language],
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
    });
    const inferenceMs = performance.now() - inferenceStartedAt;

    scope.postMessage({
      type: "result",
      text: output.text,
      chunks: output.chunks ?? [],
      loadMs,
      inferenceMs,
      totalMs: performance.now() - startedAt,
      device: backend,
      model: message.model,
    });
  } catch (error) {
    scope.postMessage({
      type: "error",
      message: errorMessage(error),
    });
  }
}

scope.onmessage = (event) => {
  if (event.data.type !== "transcribe") return;
  void transcribe(event.data);
};
