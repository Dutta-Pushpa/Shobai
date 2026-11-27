export type SourceReference = string;

export type SourceKind = "text" | "pdf" | "image";

export type SourceInfo = {
  kind: SourceKind;
  filename?: string;
  mimeType?: string;
  byteSize?: number;
  pageCount?: number;
};

export type ImageDescription = {
  description: string;
  confidenceNote?: string;
  sourceRef?: SourceReference;
};

export type AdaptationStatus =
  | "disabled"
  | "not_configured"
  | "complete"
  | "partial"
  | "failed";

export type AdaptationInfo = {
  status: AdaptationStatus;
  provider?: string;
  model?: string;
  warnings: string[];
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
  source: SourceInfo;
  sections: ContentSection[];
  adaptation?: AdaptationInfo;
  report: {
    extractionStatus: "complete" | "partial" | "failed";
    generatedOutputs: string[];
    warnings: string[];
  };
};
