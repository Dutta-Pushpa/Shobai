import { AI_LIMITS } from "@/lib/config";
import { adaptationResponseSchema } from "@/lib/validation/adaptation";
import type { AdaptationInput, AdaptationProvider } from "@/lib/ai/types";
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
  adapted: {
    simpleText?: string;
    keyPoints?: string[];
    definitions?: Array<{ term: string; explanation: string }>;
    uncertainties?: string[];
  },
): { section: ContentSection; labels: string[] } {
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

export async function adaptDocument(
  document: ProcessedDocument,
  options: {
    requested: boolean;
    provider: AdaptationProvider | null;
  },
): Promise<ProcessedDocument> {
  if (!options.requested) {
    return {
      ...document,
      adaptation: { status: "disabled", warnings: [] },
    };
  }

  if (!options.provider) {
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

  let raw: unknown;
  try {
    raw = await options.provider.adapt(input);
  } catch {
    return failed(
      document,
      "The configured AI provider could not be reached or did not finish. Source-only views remain available.",
    );
  }

  const parsed = adaptationResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return failed(
      document,
      "The AI provider returned an invalid adaptation. Source-only views remain available.",
    );
  }

  const adaptedById = new Map<
    string,
    (typeof parsed.data.sections)[number]
  >();
  const duplicateIds = new Set<string>();
  for (const item of parsed.data.sections) {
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

  const requestedIds = new Set(input.sections.map((section) => section.id));
  const unknownIds = [...adaptedById.keys()].filter(
    (id) => !requestedIds.has(id),
  );

  const labels = new Set<string>();
  let adaptedCount = 0;
  const sections = document.sections.map((section) => {
    const adapted = adaptedById.get(section.id);
    if (!adapted || !hasGeneratedOutput(adapted)) return section;
    const merged = mergeSection(section, adapted);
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
  if (adaptedCount < input.sections.length) {
    warnings.push(
      `AI adaptation returned usable output for ${adaptedCount} of ${input.sections.length} sent sections.`,
    );
  }
  const status =
    omittedSections === 0 &&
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
      provider: options.provider.name,
      model: options.provider.model,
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
