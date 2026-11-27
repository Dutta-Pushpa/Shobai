export type DetectedLanguage = "bn" | "en" | "und";

const BANGLA_CHARACTER = /[\u0980-\u09ff]/u;
const LATIN_CHARACTER = /[A-Za-z]/;

/**
 * Script-based heuristic used for warnings only. The user's selected language
 * remains authoritative because mixed-script documents are common.
 */
export function detectLanguage(text: string): DetectedLanguage {
  let bangla = 0;
  let latin = 0;

  for (const character of text) {
    if (BANGLA_CHARACTER.test(character)) bangla += 1;
    else if (LATIN_CHARACTER.test(character)) latin += 1;
  }

  if (bangla === 0 && latin === 0) return "und";
  if (bangla === 0) return "en";
  if (latin === 0) return "bn";
  return bangla / (bangla + latin) >= 0.3 ? "bn" : "en";
}

export function languageMismatchWarning(
  selected: "bn" | "en",
  detected: DetectedLanguage,
): string | null {
  if (detected === "und" || detected === selected) return null;
  if (selected === "bn") {
    return "The selected language is Bangla, but the extracted text looks mostly English. Check the language setting before adapting it.";
  }
  return "The selected language is English, but the extracted text looks mostly Bangla. Check the language setting before adapting it.";
}
