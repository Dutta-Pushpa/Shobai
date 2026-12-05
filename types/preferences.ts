export type ReadingMode = "audio-first" | "simplified-reading" | "visual-cards";
export type ContentLanguage = "bn" | "en";

export type AccessPreferences = {
  language: ContentLanguage;
  defaultMode: ReadingMode;
  largerText: boolean;
  increasedSpacing: boolean;
  highContrast: boolean;
  reducedClutter: boolean;
  imageDescriptions: boolean;
  captions: boolean;
  keyboardFirst: boolean;
};

export const defaultAccessPreferences: AccessPreferences = {
  language: "bn",
  defaultMode: "simplified-reading",
  largerText: false,
  increasedSpacing: false,
  highContrast: false,
  reducedClutter: false,
  imageDescriptions: false,
  captions: false,
  keyboardFirst: false,
};
