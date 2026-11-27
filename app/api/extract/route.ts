import { handleExtract } from "@/lib/api/extract-handler";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  return handleExtract(request);
}
