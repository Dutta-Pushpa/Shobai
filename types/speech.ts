export type SpeechLanguage = "bn" | "en";

export type SpeechCapability = {
  configured: boolean;
  provider?: string;
  voices?: Partial<Record<SpeechLanguage, string>>;
};

export type SpeechStatusSuccess = {
  ok: true;
  requestId: string;
  speech: SpeechCapability;
};
