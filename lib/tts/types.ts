import type { SpeechLanguage } from "@/types/speech";

export type SpeechSynthesisInput = {
  text: string;
  language: SpeechLanguage;
};

export type SpeechSynthesisResult = {
  audio: Uint8Array;
  contentType: string;
  voice: string;
};

export type SpeechProvider = {
  name: string;
  voices: Record<SpeechLanguage, string>;
  synthesize(input: SpeechSynthesisInput): Promise<SpeechSynthesisResult>;
};
