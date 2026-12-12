export type ErrorCode =
  | "INVALID_REQUEST"
  | "EMPTY_INPUT"
  | "TEXT_TOO_LARGE"
  | "FILE_TOO_LARGE"
  | "IMAGE_TOO_LARGE"
  | "UNSUPPORTED_FILE_TYPE"
  | "FILE_TYPE_MISMATCH"
  | "CORRUPT_FILE"
  | "ENCRYPTED_PDF"
  | "TOO_MANY_PAGES"
  | "NO_TEXT"
  | "TIMEOUT"
  | "SERVER_BUSY"
  | "RATE_LIMITED"
  | "FORBIDDEN_ORIGIN"
  | "OCR_UNAVAILABLE"
  | "SPEECH_TOO_LARGE"
  | "SPEECH_NOT_CONFIGURED"
  | "SPEECH_TIMEOUT"
  | "SPEECH_FAILED"
  | "TRANSCRIPTION_NOT_CONFIGURED"
  | "TRANSCRIPTION_TOO_LARGE"
  | "TRANSCRIPTION_FAILED"
  | "TRANSCRIPTION_TIMEOUT"
  | "TRANSCRIPTION_PROVIDER_ERROR"
  | "VISION_TOO_LARGE"
  | "VISION_NOT_CONFIGURED"
  | "VISION_TIMEOUT"
  | "VISION_FAILED"
  | "INTERNAL";

type ErrorDefinition = {
  status: number;
  message: string;
  nextStep: string;
};

const DEFINITIONS: Record<ErrorCode, ErrorDefinition> = {
  INVALID_REQUEST: {
    status: 400,
    message: "The request could not be understood.",
    nextStep: "Reload the page and try again.",
  },
  EMPTY_INPUT: {
    status: 400,
    message: "No content was received.",
    nextStep: "Paste some text or choose a supported file, then try again.",
  },
  TEXT_TOO_LARGE: {
    status: 413,
    message: "The text is longer than the 60,000-character limit.",
    nextStep: "Shorten the text, or split it into smaller parts.",
  },
  FILE_TOO_LARGE: {
    status: 413,
    message: "The file is larger than the 10 MB limit.",
    nextStep: "Choose a smaller file, or paste the important text instead.",
  },
  IMAGE_TOO_LARGE: {
    status: 422,
    message: "The image has more pixels than this build can process safely.",
    nextStep: "Resize the image so its longest side is under 6,000 pixels.",
  },
  UNSUPPORTED_FILE_TYPE: {
    status: 415,
    message: "This file type is not supported.",
    nextStep: "Use a text-layer PDF, PNG, or JPEG file.",
  },
  FILE_TYPE_MISMATCH: {
    status: 415,
    message: "The file contents do not match its name or declared type.",
    nextStep: "Export the file again in a supported format, then retry.",
  },
  CORRUPT_FILE: {
    status: 422,
    message: "The file could not be read. It may be damaged or malformed.",
    nextStep: "Try another copy of the file, or paste the text instead.",
  },
  ENCRYPTED_PDF: {
    status: 422,
    message: "Password-protected PDFs are not supported.",
    nextStep: "Remove the password in a PDF editor, then try again.",
  },
  TOO_MANY_PAGES: {
    status: 422,
    message: "The PDF has more pages than the 50-page limit.",
    nextStep: "Split the PDF, or paste the relevant pages instead.",
  },
  NO_TEXT: {
    status: 422,
    message: "No readable text was found.",
    nextStep: "Check that the file contains selectable text, or paste the text instead.",
  },
  TIMEOUT: {
    status: 504,
    message: "Processing took too long and was stopped.",
    nextStep: "Try a smaller file or a shorter passage.",
  },
  SERVER_BUSY: {
    status: 503,
    message: "The server is busy processing other files.",
    nextStep: "Wait a moment and try again, or paste the text instead.",
  },
  RATE_LIMITED: {
    status: 429,
    message: "Too many processing requests were sent from this connection.",
    nextStep: "Wait a few minutes before trying again.",
  },
  FORBIDDEN_ORIGIN: {
    status: 403,
    message: "This site is not allowed to use the Shobai processing service.",
    nextStep: "Open Shobai directly and try again.",
  },
  OCR_UNAVAILABLE: {
    status: 503,
    message: "Image text extraction is temporarily unavailable.",
    nextStep: "Paste the text instead, or try again later.",
  },
  SPEECH_TOO_LARGE: {
    status: 413,
    message: "This passage is too long for one speech request.",
    nextStep: "Try a shorter passage, or use browser speech instead.",
  },
  SPEECH_NOT_CONFIGURED: {
    status: 503,
    message: "Server-side speech is not configured.",
    nextStep: "Use the transcript or browser speech instead.",
  },
  SPEECH_TIMEOUT: {
    status: 504,
    message: "Server-side speech took too long and was stopped.",
    nextStep: "Try a shorter passage, or use browser speech instead.",
  },
  SPEECH_FAILED: {
    status: 502,
    message: "Server-side speech could not be generated.",
    nextStep:
      "The transcript is still available. Try again, or use browser speech instead.",
  },
  TRANSCRIPTION_NOT_CONFIGURED: {
    status: 503,
    message: "Speech-to-text transcription is not configured.",
    nextStep:
      "Try browser fallback transcription, or paste the text instead.",
  },
  TRANSCRIPTION_TOO_LARGE: {
    status: 413,
    message: "The audio file is larger than the 25 MB limit or longer than 10 minutes.",
    nextStep:
      "Choose a smaller or shorter audio file, or paste the text instead.",
  },
  TRANSCRIPTION_FAILED: {
    status: 502,
    message: "Speech-to-text transcription could not be completed.",
    nextStep:
      "Try again, use browser fallback transcription, or paste the text instead.",
  },
  TRANSCRIPTION_TIMEOUT: {
    status: 504,
    message: "Speech-to-text transcription took too long and was stopped.",
    nextStep:
      "Try a shorter audio clip, use browser fallback transcription, or paste the text instead.",
  },
  TRANSCRIPTION_PROVIDER_ERROR: {
    status: 502,
    message: "The transcription provider returned an error.",
    nextStep:
      "Try again later, use browser fallback transcription, or paste the text instead.",
  },
  VISION_TOO_LARGE: {
    status: 413,
    message: "The image is larger than the 8 MB limit for AI description.",
    nextStep: "Resize the image, or use text extraction without AI description.",
  },
  VISION_NOT_CONFIGURED: {
    status: 503,
    message: "AI image description is not configured on this deployment.",
    nextStep:
      "The extracted text is still available. Ask the operator to configure a vision model.",
  },
  VISION_TIMEOUT: {
    status: 504,
    message: "AI image description took too long and was stopped.",
    nextStep: "Try a smaller image, or continue with the extracted text.",
  },
  VISION_FAILED: {
    status: 502,
    message: "AI image description could not be completed.",
    nextStep:
      "The extracted text is still available. Try again, or describe the image yourself.",
  },
  INTERNAL: {
    status: 500,
    message: "Something went wrong while processing the content.",
    nextStep: "Try again. If the problem continues, use the text input instead.",
  },
};

export type AppErrorOptions = {
  nextStep?: string;
  /** Seconds to wait, used by rate limiting. */
  retryAfterSeconds?: number;
  cause?: unknown;
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly userMessage: string;
  readonly nextStep: string;
  readonly retryAfterSeconds?: number;

  constructor(code: ErrorCode, options: AppErrorOptions = {}) {
    const definition = DEFINITIONS[code];
    super(definition.message, { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.status = definition.status;
    this.userMessage = definition.message;
    this.nextStep = options.nextStep ?? definition.nextStep;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export type ErrorPayload = {
  ok: false;
  requestId: string;
  error: {
    code: ErrorCode;
    message: string;
    nextStep: string;
  };
};

export type ErrorResult = {
  status: number;
  headers: Record<string, string>;
  body: ErrorPayload;
};

export function toErrorResult(error: unknown, requestId: string): ErrorResult {
  const appError =
    error instanceof AppError ? error : new AppError("INTERNAL", { cause: error });

  const headers: Record<string, string> = {
    "cache-control": "no-store",
  };
  if (appError.retryAfterSeconds !== undefined) {
    headers["retry-after"] = String(appError.retryAfterSeconds);
  }

  return {
    status: appError.status,
    headers,
    body: {
      ok: false,
      requestId,
      error: {
        code: appError.code,
        message: appError.userMessage,
        nextStep: appError.nextStep,
      },
    },
  };
}
