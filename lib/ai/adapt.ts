import { AI_LIMITS } from "@/lib/config";
import { adaptationResponseSchema } from "@/lib/validation/adaptation";
import {
  ProviderCallError,
  type AdaptationInput,
  type AdaptationProvider,
  type ReadingLevel,
} from "@/lib/ai/types";
import { detectLanguage } from "@/lib/processing/language";
import { isNotSimpler } from "@/lib/processing/readability";
import type {
  AdaptationInfo,
  ContentSection,
  ProcessedDocument,
} from "@/types/content";

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

const BANGLA_DIGIT_ZERO = 0x09e6;

/** Maps Bangla digits (০–৯) to ASCII so "১০১" and "101" compare as equal. */
export function normalizeDigits(text: string): string {
  return text.replace(/[\u09E6-\u09EF]/gu, (digit) =>
    String(digit.codePointAt(0)! - BANGLA_DIGIT_ZERO),
  );
}

function numericTokens(text: string): string[] {
  return normalizeDigits(text).match(/\p{Nd}+(?:[.,]\p{Nd}+)*/gu) ?? [];
}

const NEGATION_PATTERNS = [
  /\b(?:not|no|never|without|avoid|stop|cannot|can't|don't|doesn't|didn't|must not|should not|do not|does not)\b/giu,
  /(?:না|নয়|নেই|কখনো|ছাড়া|নিষেধ|ভুলবেন না|করবেন না)/gu,
];

const MEASUREMENT_PATTERN =
  /\b\p{Nd}+(?:[.,]\p{Nd}+)?\s?(?:mg|ml|mcg|µg|kg|g|%|hours?|hrs?|days?|weeks?|months?|minutes?|mins?|times?|doses?|tablets?|capsules?)\b/giu;

// Bangla script has no \b word boundaries in JS regex, so match unit words directly.
const BANGLA_MEASUREMENT_PATTERN =
  /\p{Nd}+(?:[.,]\p{Nd}+)?\s?(?:মিলিগ্রাম|মিগ্রা|মিলি|গ্রাম|কেজি|শতাংশ|ঘণ্টা|ঘন্টা|দিন|সপ্তাহ|মাস|মিনিট|বার|ডোজ|ট্যাবলেট|ক্যাপসুল|গ্লাস|ডিগ্রি|চামচ)/gu;

const DATE_TIME_PATTERN =
  /\b(?:\p{Nd}{1,4}[./-]\p{Nd}{1,2}[./-]\p{Nd}{1,4}|\p{Nd}{1,2}:\p{Nd}{2}(?:\s?[ap]\.?m\.?)?)\b/giu;

const SAFETY_PATTERNS = [
  /\b(?:warning|danger|emergency|urgent|allergic|allergy|reaction|side effect|overdose|hospital|doctor|clinic|call)\b/giu,
  /(?:সতর্ক|জরুরি|বিপদ|অ্যালার্জি|প্রতিক্রিয়া|ওভারডোজ|হাসপাতাল|চিকিৎসক|ডাক্তার)/gu,
];

function matchedTerms(text: string, patterns: RegExp[]): string[] {
  const terms = new Set<string>();
  for (const pattern of patterns) {
    for (const match of normalizeDigits(text).matchAll(pattern)) {
      const term = match[0].trim().toLocaleLowerCase();
      if (term) terms.add(term);
    }
  }
  return [...terms];
}

function missingTerms(source: string, generated: string, patterns: RegExp[]): string[] {
  const generatedLower = normalizeDigits(generated).toLocaleLowerCase();
  return matchedTerms(source, patterns).filter(
    (term) => !generatedLower.includes(term),
  );
}

function generatedContentTexts(adapted: {
  simpleText?: string;
  keyPoints?: string[];
  definitions?: Array<{ term: string; explanation: string }>;
  uncertainties?: string[];
}): string[] {
  const texts: string[] = [];
  if (adapted.simpleText) texts.push(adapted.simpleText);
  for (const point of adapted.keyPoints ?? []) texts.push(point);
  for (const definition of adapted.definitions ?? []) {
    texts.push(definition.term);
    texts.push(definition.explanation);
  }
  return texts;
}

/**
 * Best-effort source-preservation checks. These are deliberately conservative:
 * they cannot prove the adaptation is faithful, but they surface omissions of
 * numbers, measurements, dates, negation, and safety-critical terms so the UI
 * can warn instead of presenting generated text as equivalent to the source.
 */
function preservationNotes(
  originalText: string,
  adapted: {
    simpleText?: string;
    keyPoints?: string[];
    definitions?: Array<{ term: string; explanation: string }>;
    uncertainties?: string[];
  },
): string[] {
  const generatedText = generatedContentTexts(adapted).join("\n");
  const notes: string[] = [];

  const generatedNumbers = new Set(numericTokens(generatedText));
  const missingNumbers = unique(numericTokens(originalText)).filter(
    (token) => !generatedNumbers.has(token),
  );
  if (missingNumbers.length > 0) {
    notes.push(
      `The generated output omits number${missingNumbers.length === 1 ? "" : "s"} from the source: ${missingNumbers
        .slice(0, 5)
        .join(", ")}. Check the source before relying on the adaptation.`,
    );
  }

  const missingMeasurements = missingTerms(
    originalText,
    generatedText,
    [MEASUREMENT_PATTERN, BANGLA_MEASUREMENT_PATTERN],
  );
  if (missingMeasurements.length > 0) {
    notes.push(
      `The generated output may have dropped measurement${missingMeasurements.length === 1 ? "" : "s"} or units: ${missingMeasurements
        .slice(0, 5)
        .join(", ")}. Verify doses, quantities, and units against the source.`,
    );
  }

  const missingDates = missingTerms(originalText, generatedText, [
    DATE_TIME_PATTERN,
  ]);
  if (missingDates.length > 0) {
    notes.push(
      `The generated output may have dropped date or time value${missingDates.length === 1 ? "" : "s"}: ${missingDates
        .slice(0, 5)
        .join(", ")}. Verify them against the source.`,
    );
  }

  const missingNegations = missingTerms(originalText, generatedText, NEGATION_PATTERNS);
  if (missingNegations.length > 0) {
    notes.push(
      `The generated output may have changed negation or a restriction (${missingNegations
        .slice(0, 5)
        .join(", ")}). Check warnings and instructions against the source.`,
    );
  }

  const missingSafetyTerms = missingTerms(originalText, generatedText, SAFETY_PATTERNS);
  if (missingSafetyTerms.length > 0) {
    notes.push(
      `The generated output may have omitted safety-critical wording (${missingSafetyTerms
        .slice(0, 5)
        .join(", ")}). Read the source warnings before relying on the adaptation.`,
    );
  }

  return notes;
}

/**
 * The concrete source details an adaptation dropped: numbers, measurements,
 * negations, and safety terms. Used to ask the provider for one repair.
 */
export function missingCriticalDetails(
  originalText: string,
  adapted: Parameters<typeof generatedContentTexts>[0],
): string[] {
  const generatedText = generatedContentTexts(adapted).join("\n");
  const generatedNumbers = new Set(numericTokens(generatedText));
  return unique([
    ...unique(numericTokens(originalText)).filter((token) => !generatedNumbers.has(token)),
    ...missingTerms(originalText, generatedText, [MEASUREMENT_PATTERN, BANGLA_MEASUREMENT_PATTERN]),
    ...missingTerms(originalText, generatedText, NEGATION_PATTERNS),
    ...missingTerms(originalText, generatedText, SAFETY_PATTERNS),
  ]).slice(0, 12);
}

/** Numbers in the AI output that never appear in the source. */
export function inventedNumbers(originalText: string, generatedText: string): string[] {
  const source = new Set(numericTokens(originalText));
  return unique(numericTokens(generatedText)).filter((token) => !source.has(token));
}

/**
 * Quality notes beyond preservation: invented numbers, wrong output script,
 * and "simplified" text that is not easier to read than the source.
 */
export function qualityNotes(
  originalText: string,
  adapted: {
    simpleText?: string;
    keyPoints?: string[];
    definitions?: Array<{ term: string; explanation: string }>;
  },
  language: "bn" | "en" | "und",
): string[] {
  const notes: string[] = [];
  const generatedText = [
    adapted.simpleText ?? "",
    ...(adapted.keyPoints ?? []),
    ...(adapted.definitions ?? []).map((item) => item.explanation),
  ].join("\n");
  const invented = inventedNumbers(originalText, generatedText);
  if (invented.length > 0) {
    notes.push(
      `The generated output contains number${invented.length === 1 ? "" : "s"} not found in the source: ${invented
        .slice(0, 5)
        .join(", ")}. Treat them as unverified.`,
    );
  }
  if (adapted.simpleText && language !== "und") {
    const detected = detectLanguage(adapted.simpleText);
    if (detected !== "und" && detected !== language) {
      notes.push(
        language === "bn"
          ? "The simplified text is not mainly in Bangla. Read the source if you need Bangla."
          : "The simplified text is not mainly in English. Read the source if you need English.",
      );
    }
  }
  if (adapted.simpleText && isNotSimpler(originalText, adapted.simpleText)) {
    notes.push(
      "The simplified text may not be easier to read than the source (sentences and words are about as long).",
    );
  }
  return notes;
}

/** Keeps only definitions whose term appears in the section heading or text. */
function groundedDefinitions(
  originalText: string,
  definitions: Array<{ term: string; explanation: string }> | undefined,
): Array<{ term: string; explanation: string }> | undefined {
  if (!definitions) return definitions;
  const haystack = normalizeDigits(originalText).toLocaleLowerCase();
  return definitions.filter((item) =>
    haystack.includes(normalizeDigits(item.term.trim()).toLocaleLowerCase()),
  );
}

function sourceInput(document: ProcessedDocument): {
  input: AdaptationInput;
  omittedSections: number;
} {
  const sections: AdaptationInput["sections"] = [];
  let characters = 0;

  for (const section of document.sections) {
    if (sections.length >= AI_LIMITS.maxSections) break;
    if (characters + section.originalText.length > AI_LIMITS.maxSourceChars) {
      break;
    }
    sections.push({
      id: section.id,
      heading: section.heading,
      text: section.originalText,
    });
    characters += section.originalText.length;
  }

  return {
    input: {
      language: document.language,
      title: document.title,
      sections,
    },
    omittedSections: document.sections.length - sections.length,
  };
}

function failed(document: ProcessedDocument, warning: string): ProcessedDocument {
  return {
    ...document,
    adaptation: {
      status: "failed",
      warnings: [warning],
    },
  };
}

function hasGeneratedOutput(section: {
  simpleText?: string;
  keyPoints?: string[];
  definitions?: unknown[];
}): boolean {
  return Boolean(
    section.simpleText ||
      (section.keyPoints && section.keyPoints.length > 0) ||
      (section.definitions && section.definitions.length > 0),
  );
}

function mergeSection(
  section: ContentSection,
  rawAdapted: {
    simpleText?: string;
    keyPoints?: string[];
    definitions?: Array<{ term: string; explanation: string }>;
    uncertainties?: string[];
  },
  language: "bn" | "en" | "und" = "und",
): { section: ContentSection; labels: string[] } {
  const adapted = {
    ...rawAdapted,
    definitions: groundedDefinitions(
      `${section.heading ?? ""}\n${section.originalText}`,
      rawAdapted.definitions,
    ),
  };
  const next: ContentSection = {
    ...section,
    keyPoints: adapted.keyPoints ?? section.keyPoints,
    definitions: adapted.definitions ?? section.definitions,
  };
  const labels: string[] = [];

  if (adapted.simpleText) {
    next.simpleText = adapted.simpleText;
    labels.push("AI simplified text");
  }
  if (adapted.keyPoints && adapted.keyPoints.length > 0) {
    labels.push("AI key points");
  }
  if (adapted.definitions && adapted.definitions.length > 0) {
    labels.push("AI definitions");
  }

  const generatedNotes = [...(adapted.uncertainties ?? [])];
  generatedNotes.push(
    ...preservationNotes(section.originalText, adapted),
    ...qualityNotes(section.originalText, adapted, language),
  );
  if (generatedNotes.length > 0) {
    next.uncertainties = unique([
      ...section.uncertainties,
      ...generatedNotes,
    ]).slice(0, 50);
  }

  return { section: next, labels };
}

function unavailableWarning(status: "not_configured"): AdaptationInfo {
  return {
    status,
    warnings: [
      "AI adaptation was requested, but no AI provider is configured. Source-only views remain available.",
    ],
  };
}

type AdaptedItem = {
  id: string;
  simpleText?: string;
  keyPoints?: string[];
  definitions?: Array<{ term: string; explanation: string }>;
  uncertainties?: string[];
};

/** Removes empty strings and arrays that strict structured output may emit. */
function compactResponse(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as { sections?: unknown }).sections)) {
    return raw;
  }
  return {
    sections: (raw as { sections: unknown[] }).sections.map((item) => {
      if (!item || typeof item !== "object") return item;
      const entry = { ...(item as Record<string, unknown>) };
      for (const key of ["simpleText", "keyPoints", "definitions", "uncertainties"]) {
        const value = entry[key];
        if (value === "" || (Array.isArray(value) && value.length === 0)) delete entry[key];
        if (Array.isArray(value) && value.length > 0 && key !== "definitions") {
          entry[key] = value.filter((part) => typeof part !== "string" || part.trim() !== "");
        }
      }
      return entry;
    }),
  };
}

/** Groups sections into batches under a character budget, never splitting one. */
export function makeBatches(
  sections: AdaptationInput["sections"],
  maxChars: number = AI_LIMITS.batchChars,
): AdaptationInput["sections"][] {
  const batches: AdaptationInput["sections"][] = [];
  let current: AdaptationInput["sections"] = [];
  let size = 0;
  for (const section of sections) {
    if (current.length > 0 && size + section.text.length > maxChars) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(section);
    size += section.text.length;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

async function runLimited<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  async function worker() {
    while (next < tasks.length) {
      const index = next;
      next += 1;
      results[index] = await tasks[index]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One provider call with a single retry for timeouts, 429, and 5xx. */
async function callProvider(
  provider: AdaptationProvider,
  input: AdaptationInput,
  deadline: number,
): Promise<AdaptedItem[] | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (Date.now() >= deadline) return null;
    try {
      const raw = await provider.adapt(input);
      const parsed = adaptationResponseSchema.safeParse(compactResponse(raw));
      return parsed.success ? parsed.data.sections : null;
    } catch (error) {
      const retryable = error instanceof ProviderCallError && error.retryable;
      if (!retryable || attempt === 1) return null;
      const wait = Math.min(
        error instanceof ProviderCallError && error.retryAfterMs ? error.retryAfterMs : AI_LIMITS.retryDelayMs,
        AI_LIMITS.maxRetryDelayMs,
      );
      if (Date.now() + wait + 1_000 >= deadline) return null;
      await sleep(wait);
    }
  }
  return null;
}

export async function adaptDocument(
  document: ProcessedDocument,
  options: {
    requested: boolean;
    provider: AdaptationProvider | null;
    readingLevel?: ReadingLevel;
    /** For tests: overrides the overall adaptation time budget. */
    budgetMs?: number;
  },
): Promise<ProcessedDocument> {
  if (!options.requested) {
    return {
      ...document,
      adaptation: { status: "disabled", warnings: [] },
    };
  }

  const provider = options.provider;
  if (!provider) {
    return {
      ...document,
      adaptation: unavailableWarning("not_configured"),
    };
  }

  const { input, omittedSections } = sourceInput(document);
  if (input.sections.length === 0) {
    return failed(
      document,
      "AI adaptation was not sent because no section fit within the adaptation size limit.",
    );
  }

  const deadline = Date.now() + (options.budgetMs ?? AI_LIMITS.totalBudgetMs);
  const base = {
    language: input.language,
    title: input.title,
    readingLevel: options.readingLevel ?? "simple",
  } satisfies Omit<AdaptationInput, "sections">;

  // 1. Batched adaptation: each batch succeeds or fails on its own.
  const batches = makeBatches(input.sections);
  const batchResults = await runLimited(
    batches.map((sections) => () => callProvider(provider, { ...base, sections }, deadline)),
    AI_LIMITS.concurrency,
  );
  const failedBatches = batchResults.filter((result) => result === null).length;
  if (failedBatches === batches.length) {
    return failed(
      document,
      "The configured AI provider could not be reached, did not finish, or returned an invalid adaptation. Source-only views remain available.",
    );
  }

  const adaptedById = new Map<string, AdaptedItem>();
  const duplicateIds = new Set<string>();
  for (const result of batchResults) {
    for (const item of result ?? []) {
      const existing = adaptedById.get(item.id);
      if (existing) {
        duplicateIds.add(item.id);
        if (!hasGeneratedOutput(existing) || hasGeneratedOutput(item)) {
          adaptedById.set(item.id, item);
        }
      } else {
        adaptedById.set(item.id, item);
      }
    }
  }

  const requestedIds = new Set(input.sections.map((section) => section.id));
  const unknownIds = [...adaptedById.keys()].filter((id) => !requestedIds.has(id));

  // 2. Repair: one targeted retry for sections that dropped critical details.
  const sourceById = new Map(input.sections.map((section) => [section.id, section]));
  const repairs = [...adaptedById.values()]
    .filter((item) => requestedIds.has(item.id) && hasGeneratedOutput(item))
    .map((item) => ({
      item,
      missing: missingCriticalDetails(sourceById.get(item.id)!.text, item),
    }))
    .filter((entry) => entry.missing.length > 0)
    .slice(0, AI_LIMITS.maxRepairs);
  let repaired = 0;
  await runLimited(
    repairs.map(({ item, missing }) => async () => {
      const result = await callProvider(
        provider,
        { ...base, repair: missing, sections: [sourceById.get(item.id)!] },
        deadline,
      );
      const candidate = result?.find((entry) => entry.id === item.id);
      if (!candidate || !hasGeneratedOutput(candidate)) return;
      const stillMissing = missingCriticalDetails(sourceById.get(item.id)!.text, candidate);
      if (stillMissing.length < missing.length) {
        adaptedById.set(item.id, candidate);
        repaired += 1;
      }
    }),
    AI_LIMITS.concurrency,
  );

  // 3. Merge into the source document. Source fields are never replaced.
  const labels = new Set<string>();
  let adaptedCount = 0;
  const sections = document.sections.map((section) => {
    const adapted = adaptedById.get(section.id);
    if (!adapted || !hasGeneratedOutput(adapted)) return section;
    const merged = mergeSection(section, adapted, document.language);
    merged.labels.forEach((label) => labels.add(label));
    adaptedCount += 1;
    return merged.section;
  });

  if (adaptedCount === 0) {
    return failed(
      document,
      "The AI provider did not return usable adapted text. Source-only views remain available.",
    );
  }

  const warnings: string[] = [];
  if (omittedSections > 0) {
    warnings.push(
      `AI adaptation was limited to ${input.sections.length} of ${document.sections.length} sections by the adaptation size limit.`,
    );
  }
  if (failedBatches > 0) {
    warnings.push(
      `${failedBatches} of ${batches.length} adaptation request${batches.length === 1 ? "" : "s"} failed or timed out; those sections show source text only.`,
    );
  }
  if (unknownIds.length > 0) {
    warnings.push(
      "The AI provider returned section identifiers that were not in the source; those items were ignored.",
    );
  }
  if (duplicateIds.size > 0) {
    warnings.push(
      "The AI provider returned duplicate section identifiers; the last usable item was kept.",
    );
  }
  if (repaired > 0) {
    warnings.push(
      `${repaired} section${repaired === 1 ? " was" : "s were"} regenerated because the first version dropped source details.`,
    );
  }
  if (adaptedCount < input.sections.length) {
    warnings.push(
      `AI adaptation returned usable output for ${adaptedCount} of ${input.sections.length} sent sections.`,
    );
  }
  const status =
    omittedSections === 0 &&
    failedBatches === 0 &&
    unknownIds.length === 0 &&
    duplicateIds.size === 0 &&
    adaptedCount === document.sections.length
      ? "complete"
      : "partial";

  return {
    ...document,
    sections,
    adaptation: {
      status,
      provider: provider.name,
      model: provider.promptVersion
        ? `${provider.model} · prompt ${provider.promptVersion}`.slice(0, 200)
        : provider.model,
      warnings,
    },
    report: {
      ...document.report,
      generatedOutputs: unique([
        ...document.report.generatedOutputs,
        ...labels,
      ]),
    },
  };
}
