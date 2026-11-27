export type AdaptationSourceSection = {
  id: string;
  heading?: string;
  text: string;
};

export type AdaptationInput = {
  language: "bn" | "en" | "und";
  title?: string;
  sections: AdaptationSourceSection[];
};

export type AdaptationProvider = {
  name: string;
  model: string;
  adapt(input: AdaptationInput): Promise<unknown>;
};
