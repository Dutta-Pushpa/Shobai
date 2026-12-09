export type AiCapability = {
  configured: boolean;
  provider?: string;
  model?: string;
};

export type AiStatusSuccess = {
  ok: true;
  requestId: string;
  ai: AiCapability;
};
