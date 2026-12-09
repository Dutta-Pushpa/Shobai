import { randomUUID } from "node:crypto";
import { getAiCapability } from "@/lib/ai/capability";
import { REQUEST_ID_HEADER } from "@/lib/config";
import type { AiStatusSuccess } from "@/types/ai";

const SECURITY_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export function handleAiStatus(): Response {
  const requestId = randomUUID();
  const body: AiStatusSuccess = {
    ok: true,
    requestId,
    ai: getAiCapability(),
  };

  return Response.json(body, {
    status: 200,
    headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
  });
}
