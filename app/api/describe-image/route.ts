import {
  handleDescribeImage,
  handleVisionStatus,
} from "@/lib/api/describe-image-handler";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(): Promise<Response> {
  return handleVisionStatus();
}

export async function POST(request: Request): Promise<Response> {
  return handleDescribeImage(request);
}
