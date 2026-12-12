import { randomUUID } from "node:crypto";
import {
  declaredContentLength,
  readBodyWithLimit,
} from "@/lib/api/read-body";
import { RATE_LIMIT, REQUEST_ID_HEADER, STT_LIMITS } from "@/lib/config";
import { AppError, toErrorResult } from "@/lib/errors";
import { assertAllowedRequestOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import {
  contentLanguageWithUndSchema,
  isContainerCompatibleWithMimeType,
  sniffAudioContainer,
  validateAudioFile,
  wavDurationSeconds,
} from "@/lib/validation/transcribe";
import { getConfiguredTranscriptionProvider } from "@/lib/stt/groq";
import type { TranscriptionResult } from "@/types/speech";

const SECURITY_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

function successResponse(result: TranscriptionResult, requestId: string): Response {
  return Response.json(
    { ok: true, requestId, result },
    {
      status: 200,
      headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
    },
  );
}

export async function handleTranscribe(request: Request): Promise<Response> {
  const requestId = randomUUID();

  try {
    assertAllowedRequestOrigin(request);
    const limit = await checkRateLimit(
      `transcribe:${getClientKey(request)}`,
      Date.now(),
      { maxRequests: RATE_LIMIT.transcribeMaxRequests },
    );
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const rawContentType = request.headers.get("content-type") ?? "";
    const mediaType = rawContentType.split(";")[0].trim().toLowerCase();
    if (mediaType !== "multipart/form-data") {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Send the audio file as multipart form data.",
      });
    }

    if (declaredContentLength(request) > STT_LIMITS.maxFileBytes + 1_000_000) {
      throw new AppError("TRANSCRIPTION_TOO_LARGE");
    }

    const rawBytes = await readBodyWithLimit(
      request,
      STT_LIMITS.maxFileBytes + 1_000_000,
      "TRANSCRIPTION_TOO_LARGE",
    );
    let form: FormData;
    try {
      form = await new Response(rawBytes.buffer as ArrayBuffer, {
        headers: { "content-type": rawContentType },
      }).formData();
    } catch {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Send the audio file as valid multipart form data.",
      });
    }

    const files = form.getAll("file");
    if (files.length !== 1) {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Attach exactly one audio file.",
      });
    }
    const file = files[0];
    if (typeof file === "string") {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Attach an audio file using the file field.",
      });
    }

    const fileValidation = validateAudioFile(file);
    if (!fileValidation.ok) {
      if (fileValidation.code === "FILE_TOO_LARGE") {
        throw new AppError("TRANSCRIPTION_TOO_LARGE");
      }
      throw new AppError(fileValidation.code, {
        nextStep: "Choose a supported audio file, or paste the text instead.",
      });
    }

    const head = new Uint8Array(await file.slice(0, 64 * 1024).arrayBuffer());
    const container = sniffAudioContainer(head);
    if (!container) {
      throw new AppError("UNSUPPORTED_FILE_TYPE", {
        nextStep:
          "The file content is not a recognised audio format. Choose an MP3, WAV, M4A, OGG, WebM, FLAC, or AAC file.",
      });
    }
    if (!isContainerCompatibleWithMimeType(container, file.type)) {
      throw new AppError("FILE_TYPE_MISMATCH", {
        nextStep:
          "The audio file content does not match its declared type. Re-save or choose the original file.",
      });
    }

    const rawLanguage = form.get("language");
    const languageResult = contentLanguageWithUndSchema.safeParse(
      typeof rawLanguage === "string" ? rawLanguage : "und",
    );
    if (!languageResult.success) {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Choose Bangla or English as the content language.",
      });
    }
    const language = languageResult.data;

    const rawDuration = form.get("duration");
    let duration = typeof rawDuration === "string" ? Number(rawDuration) : 0;
    if (!Number.isFinite(duration) || duration < 0) {
      duration = 0;
    }
    // Trust the header over the client for WAV; for other containers the
    // client-reported duration is still capped so honest clients fail early.
    const headerDuration = wavDurationSeconds(head);
    if (headerDuration !== null) duration = headerDuration;
    if (duration > STT_LIMITS.maxDurationSeconds) {
      throw new AppError("TRANSCRIPTION_TOO_LARGE");
    }

    const provider = getConfiguredTranscriptionProvider();
    if (!provider) {
      throw new AppError("TRANSCRIPTION_NOT_CONFIGURED");
    }

    const result = await provider.transcribe({
      audio: file,
      duration,
      language,
    });

    return successResponse(result, requestId);
  } catch (error) {
    const result = toErrorResult(error, requestId);
    return Response.json(result.body, {
      status: result.status,
      headers: {
        ...result.headers,
        ...SECURITY_HEADERS,
        [REQUEST_ID_HEADER]: requestId,
      },
    });
  }
}
