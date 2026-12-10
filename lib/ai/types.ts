export type AdaptationSourceSection = {
  id: string;
  heading?: string;
  text: string;
};

export type ReadingLevel = "simple" | "very-simple";

export type AdaptationInput = {
  language: "bn" | "en" | "und";
  title?: string;
  readingLevel?: ReadingLevel;
  /** Source details a previous attempt dropped; asks the model to restore them. */
  repair?: string[];
  sections: AdaptationSourceSection[];
};

/** Error from a provider call, marked retryable for timeouts, 429, and 5xx. */
export class ProviderCallError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "ProviderCallError";
  }
}

export type AdaptationProvider = {
  name: string;
  model: string;
  promptVersion?: string;
  adapt(input: AdaptationInput): Promise<unknown>;
};
