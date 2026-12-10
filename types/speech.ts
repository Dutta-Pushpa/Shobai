export type SpeechLanguage = "bn" | "en";

export type SpeechCapability = {
  configured: boolean;
  provider?: string;
  voices?: Partial<Record<SpeechLanguage, string>>;
};

export type SpeechStatusSuccess = {
  ok: true;
  requestId: string;
  speech: SpeechCapability;
};

/** Content language for transcription. `und` lets the provider auto-detect. */
export type TranscriptionLanguage = "bn" | "en" | "und";

export type TranscriptChunk = {
  timestamp: [number, number | null];
  text: string;
};

export type TranscriptionResult = {
  text: string;
  chunks: TranscriptChunk[];
  language: TranscriptionLanguage;
  duration: number;
  model: string;
  device: "groq" | "browser" | "wasm" | "webgpu";
  loadMs: number;
  inferenceMs: number;
  totalMs: number;
};

export type TranscriptionProvider = {
  name: string;
  languages: TranscriptionLanguage[];
  transcribe(input: TranscriptionInput): Promise<TranscriptionResult>;
};

export type TranscriptionInput = {
  /** The audio file blob (client-supplied; Groq forwards it directly, the
   *  browser provider decodes it to 16 kHz mono PCM for its worker). */
  audio: Blob;
  duration: number;
  language: TranscriptionLanguage;
};

export type TranscriptionCapability = {
  configured: boolean;
  provider?: string;
  /** "none" when the deployment's CSP does not allow on-device transcription. */
  fallback: "browser" | "none";
};
