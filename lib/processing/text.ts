import { INPUT_LIMITS } from "@/lib/config";
import { AppError } from "@/lib/errors";
import type { ContentSection, ProcessedDocument } from "@/types/content";
import {
  detectLanguage,
  languageMismatchWarning,
} from "@/lib/processing/language";

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function textByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function normalizeTitle(title: string | undefined): string | undefined {
  const cleaned = title?.replace(/\s+/g, " ").trim().slice(0, INPUT_LIMITS.maxTitleChars);
  return cleaned ? cleaned : undefined;
}

export function titleFromFilename(filename: string): string | undefined {
  const withoutExtension = filename.replace(/\.[^.]+$/, "");
  return normalizeTitle(withoutExtension);
}

function detectHeading(block: string): string | undefined {
  if (block.includes("\n")) return undefined;
  const plain = block.replace(/^#{1,6}\s+/, "").trim();
  if (!plain || plain.length > 80) return undefined;
  if (/[.!?।:;,]$/.test(plain)) return undefined;
  if (/^([-*•]|\d+[.)])\s/.test(plain)) return undefined;
  if (plain.split(/\s+/).length > 12) return undefined;
  return plain;
}

function chunkText(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];

  const sentences = text.split(/(?<=[.!?।])\s+/u);
  const chunks: string[] = [];
  let current = "";

  const push = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxChars && current) push();
    current = current ? `${current} ${sentence}` : sentence;

    while (current.length > maxChars) {
      const part = current.slice(0, maxChars).trim();
      if (part) chunks.push(part);
      current = current.slice(maxChars);
    }
  }
  push();

  return chunks.length > 0 ? chunks : [text.slice(0, maxChars)];
}

export type SectionSplitOptions = {
  /** Returns the source reference for a given source block. */
  blockRef: (blockIndex: number) => string;
  startIndex: number;
  detectHeadings?: boolean;
  /** IDs already used by previous calls, to avoid duplicate section IDs. */
  usedIds?: Set<string>;
};

export type SectionSplitResult = {
  sections: ContentSection[];
  truncated: boolean;
};

export function splitIntoSections(
  text: string,
  options: SectionSplitOptions,
): SectionSplitResult {
  const {
    blockRef,
    startIndex,
    detectHeadings = true,
    usedIds,
  } = options;
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  const sections: ContentSection[] = [];
  let truncated = false;
  let pendingHeading: string | undefined;
  const localUsedIds = new Set(usedIds);

  for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
    if (sections.length >= INPUT_LIMITS.maxSections) {
      truncated = true;
      break;
    }

    const block = blocks[blockIndex];
    const heading = detectHeadings ? detectHeading(block) : undefined;
    const hasFollowingBlock = blockIndex < blocks.length - 1;

    if (heading && !pendingHeading && hasFollowingBlock) {
      pendingHeading = heading;
      continue;
    }

    const ref = blockRef(blockIndex);
    const chunks = chunkText(block, INPUT_LIMITS.maxSectionChars);
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex += 1) {
      if (sections.length >= INPUT_LIMITS.maxSections) {
        truncated = true;
        break;
      }
      const id = `section-${startIndex + sections.length + 1}`;
      if (localUsedIds.has(id)) {
        truncated = true;
        break;
      }
      localUsedIds.add(id);
      sections.push({
        id,
        heading: chunkIndex === 0 ? pendingHeading : undefined,
        originalText: chunks[chunkIndex],
        keyPoints: [],
        definitions: [],
        imageDescriptions: [],
        sourceRefs: [
          chunkIndex === 0 ? ref : `${ref}/part:${chunkIndex + 1}`,
        ],
        uncertainties: [],
      });
    }
    pendingHeading = undefined;
  }

  if (pendingHeading && sections.length < INPUT_LIMITS.maxSections) {
    const id = `section-${startIndex + sections.length + 1}`;
    if (!localUsedIds.has(id)) {
      sections.push({
        id,
        originalText: pendingHeading,
        keyPoints: [],
        definitions: [],
        imageDescriptions: [],
        sourceRefs: [blockRef(blocks.length - 1)],
        uncertainties: [],
      });
    } else {
      truncated = true;
    }
  } else if (pendingHeading) {
    truncated = true;
  }

  return { sections, truncated };
}

export function buildTextDocument(input: {
  text: string;
  language: "bn" | "en";
  title?: string;
}): ProcessedDocument {
  const trimmed = input.text.trim();
  if (!trimmed) throw new AppError("EMPTY_INPUT");
  if (trimmed.length > INPUT_LIMITS.maxTextChars) {
    throw new AppError("TEXT_TOO_LARGE");
  }
  if (textByteLength(trimmed) > INPUT_LIMITS.maxTextBytes) {
    throw new AppError("TEXT_TOO_LARGE");
  }

  const normalized = normalizeText(trimmed);
  if (!normalized) throw new AppError("EMPTY_INPUT");

  const detected = detectLanguage(normalized);
  const warnings: string[] = [];
  const mismatch = languageMismatchWarning(input.language, detected);
  if (mismatch) warnings.push(mismatch);

  const { sections, truncated } = splitIntoSections(normalized, {
    blockRef: (blockIndex) => `text:${blockIndex + 1}`,
    startIndex: 0,
  });

  if (truncated) {
    warnings.push(
      `Only the first ${INPUT_LIMITS.maxSections} sections were kept. The source is longer than this build returns in one result.`,
    );
  }

  return {
    id: `doc-${crypto.randomUUID()}`,
    language: input.language,
    title: normalizeTitle(input.title),
    source: {
      kind: "text",
      byteSize: textByteLength(trimmed),
    },
    sections,
    report: {
      extractionStatus: truncated ? "partial" : "complete",
      generatedOutputs: [],
      warnings,
    },
  };
}
