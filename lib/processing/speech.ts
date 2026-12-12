/**
 * Text used for read-aloud and server speech. AI image descriptions are
 * appended after the source text and never replace it, so the spoken output
 * keeps the extracted source first.
 */
export function sectionSpeechText(
  section: { originalText: string; imageDescriptions?: Array<{ description: string }> },
  language: "bn" | "en" | "und" = "und",
): string {
  const prefix = language === "bn" ? "ছবির বর্ণনা।" : "Image description.";
  const descriptions = (section.imageDescriptions ?? [])
    .map((item) => item.description.trim())
    .filter(Boolean)
    .map((text) => `${prefix} ${text}`);
  return [section.originalText.trim(), ...descriptions].filter(Boolean).join("\n\n");
}

/**
 * Splits source text into speech-sized chunks without adding to or removing
 * words. Chunk boundaries prefer sentences, then words, then hard character
 * limits for unbroken tokens.
 */
export function splitSpeechText(text: string, maxChars: number): string[] {
  const normalized = text.replace(/\s+/gu, " ").trim();
  if (!normalized) return [];
  if (maxChars < 1) throw new Error("maxChars must be positive.");
  if (normalized.length <= maxChars) return [normalized];

  const chunks: string[] = [];
  const push = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) chunks.push(trimmed);
  };

  const sentences =
    normalized.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/gu) ?? [normalized];
  let current = "";

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if (sentence.length > maxChars) {
      push(current);
      current = "";

      const words = sentence.split(" ");
      let piece = "";
      for (const word of words) {
        if (word.length > maxChars) {
          push(piece);
          piece = "";
          for (let index = 0; index < word.length; index += maxChars) {
            push(word.slice(index, index + maxChars));
          }
          continue;
        }

        if (piece && piece.length + 1 + word.length > maxChars) {
          push(piece);
          piece = word;
        } else {
          piece = piece ? `${piece} ${word}` : word;
        }
      }
      push(piece);
      continue;
    }

    if (current && current.length + 1 + sentence.length > maxChars) {
      push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }

  push(current);
  return chunks;
}
