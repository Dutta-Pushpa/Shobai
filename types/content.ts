export type SourceReference = string;

export type ImageDescription = {
  description: string;
  confidenceNote?: string;
  sourceRef?: SourceReference;
};

export type ContentSection = {
  id: string;
  heading?: string;
  originalText: string;
  simpleText?: string;
  keyPoints: string[];
  definitions: Array<{ term: string; explanation: string }>;
  imageDescriptions: ImageDescription[];
  sourceRefs: SourceReference[];
  uncertainties: string[];
};

export type ProcessedDocument = {
  id: string;
  language: "bn" | "en" | "und";
  title?: string;
  sections: ContentSection[];
  report: {
    extractionStatus: "complete" | "partial" | "failed";
    generatedOutputs: string[];
    warnings: string[];
  };
};
