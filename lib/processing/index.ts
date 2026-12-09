import {
  INPUT_LIMITS,
  PROCESSING_LIMITS,
} from "@/lib/config";
import { AppError } from "@/lib/errors";
import { buildImageDocument } from "@/lib/processing/image";
import { buildPdfDocument } from "@/lib/processing/pdf";
import { buildTextDocument } from "@/lib/processing/text";
import { validateUpload } from "@/lib/security/upload";
import { validateProcessedDocument } from "@/lib/validation/content";
import type { ProcessedDocument } from "@/types/content";

type Waiter = {
  resolve: () => void;
  reject: (error: AppError) => void;
  timer: ReturnType<typeof setTimeout>;
};

let activeExtractions = 0;
const extractionWaiters: Waiter[] = [];

function drainExtractionQueue(): void {
  while (
    activeExtractions < PROCESSING_LIMITS.maxConcurrentFileExtractions &&
    extractionWaiters.length > 0
  ) {
    const waiter = extractionWaiters.shift();
    if (!waiter) return;
    clearTimeout(waiter.timer);
    activeExtractions += 1;
    waiter.resolve();
  }
}

function releaseExtractionSlot(): void {
  activeExtractions = Math.max(0, activeExtractions - 1);
  drainExtractionQueue();
}

function acquireExtractionSlot(deadlineAt: number): Promise<void> {
  if (activeExtractions < PROCESSING_LIMITS.maxConcurrentFileExtractions) {
    activeExtractions += 1;
    return Promise.resolve();
  }

  if (extractionWaiters.length >= PROCESSING_LIMITS.maxQueuedFileExtractions) {
    return Promise.reject(new AppError("SERVER_BUSY"));
  }

  const remainingMs = deadlineAt - Date.now();
  if (remainingMs <= 0) {
    return Promise.reject(new AppError("TIMEOUT"));
  }

  return new Promise<void>((resolve, reject) => {
    const waiter: Waiter = {
      resolve,
      reject,
      timer: setTimeout(() => {
        const index = extractionWaiters.indexOf(waiter);
        if (index >= 0) extractionWaiters.splice(index, 1);
        reject(new AppError("TIMEOUT"));
      }, remainingMs),
    };
    extractionWaiters.push(waiter);
  });
}

/**
 * Runs a file extraction with a bounded queue and an overall deadline. The
 * underlying parser/OCR call cannot be aborted safely, so the slot stays
 * occupied until it settles even when the caller has already received TIMEOUT.
 * That keeps worker concurrency capped instead of leaking background work.
 */
async function runFileExtraction<T>(
  task: () => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const deadlineAt = Date.now() + timeoutMs;
  await acquireExtractionSlot(deadlineAt);

  if (Date.now() >= deadlineAt) {
    releaseExtractionSlot();
    throw new AppError("TIMEOUT");
  }

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    releaseExtractionSlot();
  };

  const taskPromise = task().finally(release);
  // If the deadline wins first, the task may still reject later. Handle it so
  // the deferred failure does not become an unhandled rejection.
  taskPromise.catch(() => undefined);

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new AppError("TIMEOUT")),
      Math.max(0, deadlineAt - Date.now()),
    );
  });

  try {
    return await Promise.race([taskPromise, timeout]);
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

  const deadlineAt = Date.now() + INPUT_LIMITS.extractionTimeoutMs;
  const document = await runFileExtraction(
    () =>
      upload.kind === "pdf"
        ? buildPdfDocument({
            bytes: upload.bytes,
            filename: upload.filename,
            language: input.language,
            title: input.title,
            deadlineAt,
          })
        : buildImageDocument({
            bytes: upload.bytes,
            filename: upload.filename,
            mimeType: upload.mimeType,
            language: input.language,
            title: input.title,
            deadlineAt,
          }),
    INPUT_LIMITS.extractionTimeoutMs,
  );

  return validateProcessedDocument(document);
}
