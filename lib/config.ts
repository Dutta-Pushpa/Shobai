/**
 * Input limits are part of the public contract (see API.md).
 * Change them here and update the documentation in the same change.
 */
export const INPUT_LIMITS = {
  /** Maximum accepted file size in bytes (10 MB). */
  maxFileBytes: 10 * 1024 * 1024,
  /** Maximum accepted pasted-text length in characters. */
  maxTextChars: 60_000,
  /** Maximum accepted pasted-text size in UTF-8 bytes (2 MB). */
  maxTextBytes: 2 * 1024 * 1024,
  /** Maximum pages read from one PDF. */
  maxPdfPages: 50,
  /** Maximum scanned PDF pages sent to OCR in one request. */
  maxOcrPages: 10,
  /** Render width in pixels for a scanned PDF page before OCR. */
  ocrRenderWidth: 1600,
  /** Maximum decoded pixels for a rendered scanned PDF page (8 MP). */
  ocrRenderMaxPixels: 8_000_000,
  /** Maximum sections produced for one document. */
  maxSections: 300,
  /** Maximum characters in one section before it is split. */
  maxSectionChars: 12_000,
  /** Maximum decoded pixels for an uploaded image (30 MP). */
  maxImagePixels: 30_000_000,
  /** Server-side extraction timeout. */
  extractionTimeoutMs: 25_000,
  /** Maximum characters accepted for a document title. */
  maxTitleChars: 200,
} as const;

/**
 * Bounds for the optional vision (image description) provider. Images are sent
 * only after an explicit user action and are never stored by Shobai.
 */
export const VISION_LIMITS = {
  /** Maximum accepted image size for a description request (8 MB). */
  maxFileBytes: 8 * 1024 * 1024,
  /** Per-request provider timeout. */
  timeoutMs: 25_000,
  /** Maximum optional context hint in characters. */
  maxContextChars: 500,
  /** Maximum provider response body in characters. */
  maxResponseChars: 60_000,
} as const;

export const SUPPORTED_FILE_TYPES = [
  { extension: ".pdf", mimeType: "application/pdf", kind: "pdf", label: "PDF" },
  { extension: ".png", mimeType: "image/png", kind: "image", label: "PNG image" },
  { extension: ".jpg", mimeType: "image/jpeg", kind: "image", label: "JPEG image" },
  { extension: ".jpeg", mimeType: "image/jpeg", kind: "image", label: "JPEG image" },
] as const;

export type SupportedFileType = (typeof SUPPORTED_FILE_TYPES)[number];

export const ACCEPTED_FILE_ATTRIBUTE = SUPPORTED_FILE_TYPES.map(
  (type) => type.extension,
).join(",");

export const ACCEPTED_MIME_TYPES = Array.from(
  new Set(SUPPORTED_FILE_TYPES.map((type) => type.mimeType)),
);

export const OCR_LANGUAGES = {
  bn: "ben+eng",
  en: "eng",
} as const;

export const RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  /** Extraction/feedback limit per client per window. */
  maxRequests: 30,
  /**
   * Speech is chunked one section at a time so a long document can require
   * many requests. This bucket stays separate from extraction and is higher.
   */
  speechMaxRequests: 120,
  /**
   * Each transcription can send up to 25 MB / 10 minutes of audio to a paid or
   * quota-limited provider, so its bucket is much tighter than extraction.
   */
  transcribeMaxRequests: 10,
  /** Upper bound for a shared-store round trip in the rate limiter. */
  storeTimeoutMs: 3_000,
  /** Image description calls per client per window; each sends an image. */
  visionMaxRequests: 10,
} as const;

/**
 * Bounds for expensive file processing. File extraction is not cancellable
 * inside PDF.js/Tesseract, so this limits how many workers can be occupied at
 * once and rejects excess work instead of growing an unbounded queue.
 */
export const PROCESSING_LIMITS = {
  maxConcurrentFileExtractions: 2,
  maxQueuedFileExtractions: 8,
} as const;

/**
 * Bounds for the optional server-side adaptation call. The provider is
 * configured through server-only environment variables; without them the app
 * returns source-only views.
 */
export const AI_LIMITS = {
  /** Per-request provider timeout. */
  timeoutMs: 18_000,
  /** Overall time for all batches, retries, and repairs of one document. */
  // Extraction (25 s) + adaptation must fit the route's 60 s maxDuration.
  totalBudgetMs: 30_000,
  /** Characters per provider request; sections are never split. */
  batchChars: 6_000,
  /** Parallel provider requests per document. */
  concurrency: 3,
  /** Sections that may get one repair request per document. */
  maxRepairs: 6,
  retryDelayMs: 800,
  maxRetryDelayMs: 3_000,
  maxSourceChars: 40_000,
  maxSections: 100,
  maxResponseChars: 400_000,
  maxKeyPoints: 8,
  maxDefinitions: 8,
  maxUncertainties: 10,
} as const;

/**
 * Bounds for the optional server-side speech call. Audio is synthesized one
 * section chunk at a time and returned directly; it is never stored.
 */
export const TTS_LIMITS = {
  /** Server-side provider timeout. */
  timeoutMs: 20_000,
  /** Client-side request timeout, including network transfer. */
  clientTimeoutMs: 30_000,
  /** Maximum characters accepted per speech request. */
  maxChars: 4_000,
  /** Maximum JSON request body in bytes. */
  maxBodyBytes: 64 * 1024,
  /** Maximum synthesized audio returned in one response (8 MB). */
  maxAudioBytes: 8 * 1024 * 1024,
} as const;

export const REQUEST_ID_HEADER = "x-request-id";

export const LANGUAGE_LABELS = {
  bn: "বাংলা (Bangla)",
  en: "English",
  und: "Undetermined",
} as const;

/**
 * Limits for the optional speech-to-text transcription feature. Audio is
 * transcribed transiently and never stored by Shobai.
 */
export const STT_LIMITS = {
  /** Maximum accepted audio duration in seconds (10 minutes). */
  maxDurationSeconds: 600,
  /** Maximum accepted audio file size in bytes (25 MB). */
  maxFileBytes: 25 * 1024 * 1024,
  /** Server-side provider timeout. */
  timeoutMs: 60_000,
  /** Target sample rate for decoded audio (16 kHz mono). */
  sampleRate: 16_000,
  /** Groq Whisper model. */
  groqModel: "whisper-large-v3-turbo",
  /** Supported audio MIME types for upload. */
  supportedAudioMimeTypes: [
    "audio/mpeg",
    "audio/wav",
    "audio/mp4",
    "audio/m4a",
    "audio/ogg",
    "audio/webm",
    "audio/flac",
    "audio/aac",
  ],
} as const;
