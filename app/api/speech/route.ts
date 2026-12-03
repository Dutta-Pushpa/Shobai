import {
  handleSpeech,
  handleSpeechStatus,
} from "@/lib/api/speech-handler";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(): Promise<Response> {
  return handleSpeechStatus();
}

export async function POST(request: Request): Promise<Response> {
  return handleSpeech(request);
}
