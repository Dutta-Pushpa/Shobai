import { randomUUID } from "node:crypto";
import { adaptDocument } from "@/lib/ai/adapt";
import { getConfiguredAiProvider } from "@/lib/ai/openai-compatible";
import { INPUT_LIMITS, REQUEST_ID_HEADER } from "@/lib/config";
import { AppError, toErrorResult } from "@/lib/errors";
import { extractFromFile, extractFromText } from "@/lib/processing";
import { textByteLength } from "@/lib/processing/text";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import {
  contentLanguageSchema,
  textRequestSchema,
} from "@/lib/validation/input";
import type { ProcessedDocument } from "@/types/content";

const SECURITY_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

function successResponse(document: ProcessedDocument, requestId: string): Response {
  return Response.json(
    { ok: true, requestId, document },
    {
      status: 200,
      headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
    },
  );
}

function declaredContentLength(request: Request): number {
  const raw = request.headers.get("content-length");
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Reads the request stream with a hard cap. This runs before multipart/JSON
 * parsing so a client that omits content-length cannot force unbounded buffering.
 */
async function readBodyWithLimit(
  request: Request,
  maxBytes: number,
  tooLargeCode: "FILE_TOO_LARGE" | "TEXT_TOO_LARGE",
): Promise<Uint8Array> {
  const body = request.body;
  if (!body) return new Uint8Array();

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
        throw new AppError(tooLargeCode);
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
  return bytes;
}

async function handleJsonRequest(
  request: Request,
): Promise<{ document: ProcessedDocument; adapt: boolean }> {
  if (declaredContentLength(request) > INPUT_LIMITS.maxTextBytes + 10_000) {
    throw new AppError("TEXT_TOO_LARGE");
  }

  const rawBytes = await readBodyWithLimit(
    request,
    INPUT_LIMITS.maxTextBytes + 10_000,
    "TEXT_TOO_LARGE",
  );
  const raw = new TextDecoder().decode(rawBytes);
  if (textByteLength(raw) > INPUT_LIMITS.maxTextBytes) {
    throw new AppError("TEXT_TOO_LARGE");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Send a valid JSON body with text and language fields.",
    });
  }

  const result = textRequestSchema.safeParse(parsed);
  if (!result.success) {
    throw new AppError("INVALID_REQUEST", {
      nextStep:
        "Send kind: \"text\", a text value, a language of bn or en, and an optional title.",
    });
  }

  return {
    document: extractFromText(result.data),
    adapt: result.data.adapt,
  };
}

async function handleMultipartRequest(
  request: Request,
): Promise<{ document: ProcessedDocument; adapt: boolean }> {
  if (declaredContentLength(request) > INPUT_LIMITS.maxFileBytes + 1_000_000) {
    throw new AppError("FILE_TOO_LARGE");
  }

  let form: FormData;
  try {
    const rawBytes = await readBodyWithLimit(
      request,
      INPUT_LIMITS.maxFileBytes + 1_000_000,
      "FILE_TOO_LARGE",
    );
    const contentType = request.headers.get("content-type") ?? "";
    form = await new Response(rawBytes.buffer as ArrayBuffer, {
      headers: { "content-type": contentType },
    }).formData();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Send the file as multipart form data and try again.",
    });
  }

  const files = form.getAll("file");
  if (files.length !== 1) {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Attach exactly one file.",
    });
  }

  const file = files[0];
  if (typeof file === "string") {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Attach a file using the file field.",
    });
  }

  if (file.size === 0) {
    throw new AppError("EMPTY_INPUT", {
      nextStep: "Choose a file that contains text, then try again.",
    });
  }
  if (file.size > INPUT_LIMITS.maxFileBytes) {
    throw new AppError("FILE_TOO_LARGE");
  }

  const language = contentLanguageSchema.safeParse(form.get("language"));
  if (!language.success) {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Choose Bangla or English as the content language.",
    });
  }

  const rawTitle = form.get("title");
  const title = typeof rawTitle === "string" ? rawTitle.trim() : undefined;
  if (title && title.length > INPUT_LIMITS.maxTitleChars) {
    throw new AppError("INVALID_REQUEST", {
      nextStep: `Keep the title under ${INPUT_LIMITS.maxTitleChars} characters.`,
    });
  }

  const rawAdapt = form.get("adapt");
  if (
    rawAdapt !== null &&
    (typeof rawAdapt !== "string" || !["true", "false"].includes(rawAdapt))
  ) {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Set adapt to true or false.",
    });
  }
  const adapt = rawAdapt === "true";

  const bytes = new Uint8Array(await file.arrayBuffer());

  return {
    document: await extractFromFile({
      bytes,
      filename: file.name,
      declaredMimeType: file.type,
      language: language.data,
      title: title || undefined,
    }),
    adapt,
  };
}

export async function handleExtract(request: Request): Promise<Response> {
  const requestId = randomUUID();

  try {
    const limit = await checkRateLimit(getClientKey(request));
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
    if (contentType.includes("application/json")) {
      const result = await handleJsonRequest(request);
      const document = await adaptDocument(result.document, {
        requested: result.adapt,
        provider: result.adapt ? getConfiguredAiProvider() : null,
      });
      return successResponse(document, requestId);
    }
    if (contentType.includes("multipart/form-data")) {
      const result = await handleMultipartRequest(request);
      const document = await adaptDocument(result.document, {
        requested: result.adapt,
        provider: result.adapt ? getConfiguredAiProvider() : null,
      });
      return successResponse(document, requestId);
    }

    throw new AppError("INVALID_REQUEST", {
      nextStep: "Send JSON text or a multipart file upload.",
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
