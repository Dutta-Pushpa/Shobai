import { randomUUID } from "node:crypto";
import {
  declaredContentLength,
  readBodyWithLimit,
} from "@/lib/api/read-body";
import { REQUEST_ID_HEADER, RATE_LIMIT, TTS_LIMITS } from "@/lib/config";
import { AppError, toErrorResult } from "@/lib/errors";
import { assertAllowedRequestOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import { getConfiguredSpeechProvider } from "@/lib/tts/azure";
import { getSpeechCapability } from "@/lib/tts/capability";
import { speechRequestSchema } from "@/lib/validation/speech";
import type { SpeechStatusSuccess } from "@/types/speech";

const SECURITY_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export function handleSpeechStatus(): Response {
  const requestId = randomUUID();
  const speech = getSpeechCapability();
  const body: SpeechStatusSuccess = {
    ok: true,
    requestId,
    speech,
  };

  return Response.json(body, {
    status: 200,
    headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
  });
}

export async function handleSpeech(request: Request): Promise<Response> {
  const requestId = randomUUID();

  try {
    assertAllowedRequestOrigin(request);
    const limit = await checkRateLimit(
      `speech:${getClientKey(request)}`,
      Date.now(),
      { maxRequests: RATE_LIMIT.speechMaxRequests },
    );
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        retryAfterSeconds: limit.retryAfterSeconds,
        nextStep:
          "Server speech has reached its request limit for now. Wait a few minutes, or switch to browser speech or the transcript.",
      });
    }

    const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
    if (!contentType.includes("application/json")) {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Send a JSON body with language and text fields.",
      });
    }

    if (declaredContentLength(request) > TTS_LIMITS.maxBodyBytes) {
      throw new AppError("SPEECH_TOO_LARGE");
    }

    const rawBytes = await readBodyWithLimit(
      request,
      TTS_LIMITS.maxBodyBytes,
      "SPEECH_TOO_LARGE",
    );

    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(rawBytes));
    } catch {
      throw new AppError("INVALID_REQUEST", {
        nextStep: "Send a valid JSON body with language and text fields.",
      });
    }

    const result = speechRequestSchema.safeParse(parsed);
    if (!result.success) {
      throw new AppError("INVALID_REQUEST", {
        nextStep:
          "Send a language of bn or en and a text value to read aloud.",
      });
    }

    const text = result.data.text.trim();
    if (!text) {
      throw new AppError("EMPTY_INPUT", {
        nextStep: "Choose a section with source text, then try again.",
      });
    }
    if (text.length > TTS_LIMITS.maxChars) {
      throw new AppError("SPEECH_TOO_LARGE");
    }

    const provider = getConfiguredSpeechProvider();
    if (!provider) {
      throw new AppError("SPEECH_NOT_CONFIGURED");
    }

    let audio;
    try {
      audio = await provider.synthesize({
        text,
        language: result.data.language,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError("SPEECH_TIMEOUT", { cause: error });
      }
      throw new AppError("SPEECH_FAILED", { cause: error });
    }

    const body = audio.audio.buffer.slice(
      audio.audio.byteOffset,
      audio.audio.byteOffset + audio.audio.byteLength,
    ) as ArrayBuffer;

    return new Response(body, {
      status: 200,
      headers: {
        ...SECURITY_HEADERS,
        "content-type": audio.contentType,
        "content-length": String(audio.audio.byteLength),
        "content-disposition": 'inline; filename="shobai-speech.mp3"',
        "x-speech-provider": provider.name,
        "x-speech-voice": audio.voice,
        [REQUEST_ID_HEADER]: requestId,
      },
    });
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
