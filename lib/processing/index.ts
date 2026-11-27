import { INPUT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import { buildImageDocument } from "@/lib/processing/image";
import { buildPdfDocument } from "@/lib/processing/pdf";
import { buildTextDocument } from "@/lib/processing/text";
import { validateUpload } from "@/lib/security/upload";
import { validateProcessedDocument } from "@/lib/validation/content";
import type { ProcessedDocument } from "@/types/content";

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new AppError("TIMEOUT")), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function extractFromText(input: {
  text: string;
  language: "bn" | "en";
  title?: string;
}): ProcessedDocument {
  return validateProcessedDocument(buildTextDocument(input));
}

export async function extractFromFile(input: {
  bytes: Uint8Array;
  filename: string;
  declaredMimeType?: string;
  language: "bn" | "en";
  title?: string;
}): Promise<ProcessedDocument> {
  const upload = validateUpload({
    filename: input.filename,
    declaredMimeType: input.declaredMimeType,
    bytes: input.bytes,
  });

  const documentPromise =
    upload.kind === "pdf"
      ? buildPdfDocument({
          bytes: upload.bytes,
          filename: upload.filename,
          language: input.language,
          title: input.title,
        })
      : buildImageDocument({
          bytes: upload.bytes,
          filename: upload.filename,
          mimeType: upload.mimeType,
          language: input.language,
          title: input.title,
        });

  const document = await withTimeout(
    documentPromise,
    INPUT_LIMITS.extractionTimeoutMs,
  );
  return validateProcessedDocument(document);
}
