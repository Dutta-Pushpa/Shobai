import { access, copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import Tesseract from "tesseract.js";
import { OCR_LANGUAGES } from "@/lib/config";
import { AppError } from "@/lib/errors";

type LanguageKey = keyof typeof OCR_LANGUAGES;

type DataPackage = {
  langPath: string;
};

const requireFromRoot = createRequire(path.join(process.cwd(), "package.json"));
const workers = new Map<LanguageKey, Promise<Tesseract.Worker>>();
const queues = new Map<LanguageKey, Promise<unknown>>();
let combinedDataPromise: Promise<string> | null = null;

function loadDataPackage(name: string): DataPackage {
  return requireFromRoot(`@tesseract.js-data/${name}`) as DataPackage;
}

async function ensureCombinedDataPath(): Promise<string> {
  if (combinedDataPromise) return combinedDataPromise;

  combinedDataPromise = (async () => {
    const directory = path.join(os.tmpdir(), "shobai-tesseract-data");
    await mkdir(directory, { recursive: true });

    const files = [
      { source: path.join(loadDataPackage("ben").langPath, "ben.traineddata.gz"), target: "ben.traineddata.gz" },
      { source: path.join(loadDataPackage("eng").langPath, "eng.traineddata.gz"), target: "eng.traineddata.gz" },
    ];

    for (const file of files) {
      const destination = path.join(directory, file.target);
      try {
        await access(destination);
      } catch {
        await copyFile(file.source, destination);
      }
    }

    return directory;
  })().catch((error) => {
    combinedDataPromise = null;
    throw error;
  });

  return combinedDataPromise;
}

async function getWorker(language: LanguageKey): Promise<Tesseract.Worker> {
  const cached = workers.get(language);
  if (cached) return cached;

  const promise = (async () => {
    const langPath =
      language === "bn" ? await ensureCombinedDataPath() : loadDataPackage("eng").langPath;

    return Tesseract.createWorker(OCR_LANGUAGES[language], 1, {
      langPath,
      gzip: true,
      cachePath: path.join(os.tmpdir(), "shobai-tesseract-cache"),
      logger: () => {},
    });
  })().catch((error) => {
    workers.delete(language);
    throw new AppError("OCR_UNAVAILABLE", { cause: error });
  });

  workers.set(language, promise);
  return promise;
}

function enqueue<T>(language: LanguageKey, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(language) ?? Promise.resolve();
  const run = previous.then(task, task);
  queues.set(
    language,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

export type OcrResult = {
  text: string;
  confidence: number;
};

/**
 * Tesseract workers are reused and serialized per language. Workers are not
 * concurrency-safe, so requests queue behind one another.
 */
export async function recognizeImage(input: {
  bytes: Uint8Array;
  language: "bn" | "en";
}): Promise<OcrResult> {
  return enqueue(input.language, async () => {
    let worker: Tesseract.Worker | null = null;
    try {
      worker = await getWorker(input.language);
      const result = await worker.recognize(Buffer.from(input.bytes));
      return {
        text: result.data.text,
        confidence: result.data.confidence,
      };
    } catch (error) {
      // Evict a crashed/broken worker so subsequent OCR calls can recover.
      workers.delete(input.language);
      await worker?.terminate().catch(() => undefined);
      if (error instanceof AppError) throw error;
      throw new AppError("OCR_UNAVAILABLE", { cause: error });
    }
  });
}

/**
 * Terminate all Tesseract workers and clear queues. Call this on process exit
 * or before serverless function shutdown to release worker resources and avoid
 * memory leaks in long-running processes.
 */
export async function terminateOcrWorkers(): Promise<void> {
  const current = Array.from(workers.values());
  workers.clear();
  queues.clear();
  await Promise.allSettled(
    current.map(async (workerPromise) => {
      const worker = await workerPromise;
      await worker.terminate();
    }),
  );
}

// Register cleanup on beforeExit so workers do not leak in long-running or
// serverless processes (Node "exit" is synchronous and cannot await terminate).
if (typeof process !== "undefined" && process.on) {
  process.on("beforeExit", () => {
    void terminateOcrWorkers();
  });
}
