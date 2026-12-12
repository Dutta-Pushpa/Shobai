export type VisionEquation = {
  /** The equation exactly as it appears in the image. */
  expression: string;
  /** The same equation read aloud, in the requested language. */
  spoken: string;
};

export type VisionDescription = {
  summary: string;
  details: string[];
  equations: VisionEquation[];
  labels: string[];
  uncertainties: string[];
};

export type VisionCapability = {
  configured: boolean;
  provider?: string;
  model?: string;
};

export type VisionStatusSuccess = {
  ok: true;
  requestId: string;
  vision: VisionCapability;
};
