export type CaptionLanguage = "bn" | "en";

export function captionLanguageCode(language: CaptionLanguage): string {
  return language === "bn" ? "bn-BD" : "en-US";
}

/** Returns the browser's speech recognition constructor when it exists. */
export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export function supportsLiveCaptions(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}
