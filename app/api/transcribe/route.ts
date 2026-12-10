import { randomUUID } from "node:crypto";
import { REQUEST_ID_HEADER } from "@/lib/config";
import { getTranscriptionCapability } from "@/lib/stt/capability";
import { handleTranscribe } from "@/lib/api/transcribe-handler";
import type { TranscriptionCapability } from "@/types/speech";

export const runtime = "nodejs";
export const maxDuration = 60;

const SECURITY_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export async function GET(): Promise<Response> {
  const requestId = randomUUID();
  const capability: TranscriptionCapability = getTranscriptionCapability();
  return Response.json(
    { ok: true, requestId, transcription: capability },
    {
      status: 200,
      headers: { ...SECURITY_HEADERS, [REQUEST_ID_HEADER]: requestId },
    },
  );
}

export async function POST(request: Request): Promise<Response> {
  return handleTranscribe(request);
}
