import type { ProcessedDocument } from "@/types/content";

export type ExtractSuccess = {
  ok: true;
  requestId: string;
  document: ProcessedDocument;
};

export type ExtractFailure = {
  ok: false;
  requestId: string;
  error: {
    code: string;
    message: string;
    nextStep: string;
  };
};

export type ExtractResponse = ExtractSuccess | ExtractFailure;
