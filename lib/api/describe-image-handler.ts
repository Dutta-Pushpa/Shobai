import { randomUUID } from "node:crypto";
import { getConfiguredVisionProvider } from "@/lib/ai/vision";
import { getVisionCapability } from "@/lib/ai/vision-capability";
import { declaredContentLength, readBodyWithLimit } from "@/lib/api/read-body";
import { VISION_LIMITS, RATE_LIMIT, REQUEST_ID_HEADER } from "@/lib/config";
import { AppError, toErrorResult } from "@/lib/errors";
import { assertAllowedRequestOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import { validateUpload } from "@/lib/security/upload";
import { contentLanguageSchema } from "@/lib/validation/input";
import { visionResponseSchema } from "@/lib/validation/vision";
import { ProviderCallError } from "@/lib/ai/types";
import type { VisionDescription, VisionStatusSuccess } from "@/types/vision";

const SECURITY_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export function handleVisionStatus(): Response {
  const requestId = randomUUID();
  const body: VisionStatusSuccess = {
    ok: true,
    requestId,
    vision: getVisionCapability(),
  };
  return Response.json(body, {
    status: 200,
    headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
  });
}

async function readMultipartImage(request: Request): Promise<{
  bytes: Uint8Array;
  filename: string;
  mimeType: "image/png" | "image/jpeg";
  language: "bn" | "en";
  context?: string;
}> {
  if (declaredContentLength(request) > VISION_LIMITS.maxFileBytes + 1_000_000) {
    throw new AppError("VISION_TOO_LARGE");
  }

  let form: FormData;
  try {
    const rawBytes = await readBodyWithLimit(
      request,
      VISION_LIMITS.maxFileBytes + 1_000_000,
      "VISION_TOO_LARGE",
    );
    const contentType = request.headers.get("content-type") ?? "";
    form = await new Response(rawBytes.buffer as ArrayBuffer, {
      headers: { "content-type": contentType },
    }).formData();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Send the image as multipart form data and try again.",
    });
  }

  const files = form.getAll("file");
  if (files.length !== 1 || typeof files[0] === "string") {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Attach exactly one PNG or JPEG image.",
    });
  }

  const file = files[0];
  if (file.size === 0) {
    throw new AppError("EMPTY_INPUT", {
      nextStep: "Choose an image that contains a diagram, equation, or scene.",
    });
  }
  if (file.size > VISION_LIMITS.maxFileBytes) {
    throw new AppError("VISION_TOO_LARGE");
  }

  const language = contentLanguageSchema.safeParse(form.get("language"));
  if (!language.success) {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Choose Bangla or English as the description language.",
    });
  }

  const rawContext = form.get("context");
  if (rawContext !== null && typeof rawContext !== "string") {
    throw new AppError("INVALID_REQUEST", {
      nextStep: "Send the optional context as text.",
    });
  }
  const context = rawContext?.trim().slice(0, VISION_LIMITS.maxContextChars) || undefined;

  const upload = validateUpload({
    bytes: new Uint8Array(await file.arrayBuffer()),
    filename: file.name,
    declaredMimeType: file.type,
  });
  if (upload.kind !== "image") {
    throw new AppError("UNSUPPORTED_FILE_TYPE", {
      nextStep: "Choose a PNG or JPEG image. PDFs use the extraction reader.",
    });
  }

  return {
    bytes: upload.bytes,
    filename: upload.filename,
    mimeType: upload.mimeType,
    language: language.data,
    context,
  };
}

export async function handleDescribeImage(request: Request): Promise<Response> {
  const requestId = randomUUID();

  try {
    assertAllowedRequestOrigin(request);
    const limit = await checkRateLimit(`vision:${getClientKey(request)}`, Date.now(), {
      maxRequests: RATE_LIMIT.visionMaxRequests,
    });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", {
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const provider = getConfiguredVisionProvider();
    if (!provider) {
      throw new AppError("VISION_NOT_CONFIGURED");
    }

    const input = await readMultipartImage(request);
    let raw: unknown;
    try {
      raw = await provider.describe(input);
    } catch (error) {
      if (error instanceof ProviderCallError) {
        throw new AppError(
          /timed out/i.test(error.message) ? "VISION_TIMEOUT" : "VISION_FAILED",
          { cause: error },
        );
      }
      throw new AppError("VISION_FAILED", { cause: error });
    }

    const parsed = visionResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError("VISION_FAILED", {
        cause: parsed.error,
        nextStep:
          "The model returned an unusable description. The extracted text is still available.",
      });
    }

    const description: VisionDescription = parsed.data;
    return Response.json(
      {
        ok: true,
        requestId,
        description,
        model: provider.model,
      },
      {
        status: 200,
        headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
      },
    );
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
