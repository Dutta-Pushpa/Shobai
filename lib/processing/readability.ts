/**
 * Lightweight, source-preserving helpers for the reading and card views.
 * These do not rewrite text; they only choose existing sentences to surface.
 */

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "been",
  "but",
  "by",
  "for",
  "from",
  "had",
  "has",
  "have",
  "he",
  "her",
  "his",
  "i",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "she",
  "that",
  "the",
  "their",
  "them",
  "they",
  "this",
  "to",
  "was",
  "were",
  "will",
  "with",
  "you",
  "your",
  "এবং",
  "অথবা",
  "কিন্তু",
  "যে",
  "এই",
  "একটি",
  "একটা",
  "হয়",
  "হতে",
  "করে",
  "জন্য",
  "সাথে",
  "থেকে",
  "মধ্যে",
  "আছে",
  "নেই",
  "তার",
  "তারা",
  "আমি",
  "আমরা",
  "আপনি",
  "এবং",
  "ও",
  "বা",
  "কে",
  "কি",
  "যা",
  "সেই",
  "এসব",
  "তবে",
]);

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?।])\s+/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function tokenize(text: string): string[] {
  return text
    .toLocaleLowerCase()
    .match(/\p{L}[\p{L}\p{N}'’-]*/gu)
    ?.filter((word) => word.length > 2 && !STOP_WORDS.has(word)) ?? [];
}

/**
 * Picks a small set of representative source sentences by word frequency and
 * position. This is extractive, not a generated summary or simplification.
 */
export function extractKeySentences(text: string, limit = 3): string[] {
  const sentences = splitSentences(text);
  if (sentences.length <= limit) return sentences;

  const frequencies = new Map<string, number>();
  for (const sentence of sentences) {
    for (const word of tokenize(sentence)) {
      frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
    }
  }

  const scored = sentences.map((sentence, index) => {
    const words = tokenize(sentence);
    const frequencyScore = words.reduce(
      (total, word) => total + (frequencies.get(word) ?? 0),
      0,
    );
    const lengthPenalty = Math.sqrt(Math.max(words.length, 1));
    const positionBonus = index === 0 ? 0.35 : 0;
    return {
      sentence,
      index,
      score: frequencyScore / lengthPenalty + positionBonus,
    };
  });

  return scored
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .sort((left, right) => left.index - right.index)
    .map((item) => item.sentence);
}

export function excerpt(text: string, maxCharacters = 260): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxCharacters) return normalized;
  const clipped = normalized.slice(0, maxCharacters);
  const lastSpace = clipped.lastIndexOf(" ");
  return `${clipped.slice(0, lastSpace > 0 ? lastSpace : maxCharacters)}…`;
}
