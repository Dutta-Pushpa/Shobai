import { randomUUID } from "node:crypto";
import { getAiCapability } from "@/lib/ai/capability";
import { REQUEST_ID_HEADER } from "@/lib/config";
import { logPing } from "@/lib/ops/ping-log";
import { getSpeechCapability } from "@/lib/tts/capability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CheckStatus = "ok" | "unavailable";

async function moduleCheck(
  loader: () => Promise<unknown>,
): Promise<CheckStatus> {
  try {
    await loader();
    return "ok";
  } catch {
    return "unavailable";
  }
}

export async function GET(request: Request): Promise<Response> {
  logPing("/api/health", request);
  const requestId = randomUUID();

  const [pdf, ocr, canvas] = await Promise.all([
    moduleCheck(() => import("unpdf")),
    moduleCheck(() => import("tesseract.js")),
    moduleCheck(() => import("@napi-rs/canvas")),
  ]);
  const checks = { pdf, ocr, canvas };
  const healthy = Object.values(checks).every((status) => status === "ok");
  // Readiness reports only whether optional adapters are configured. Provider
  // names, models, voices, and endpoints stay behind their dedicated endpoints
  // so the public health payload remains bounded.
  const capabilities = {
    ai: { configured: getAiCapability().configured },
    speech: { configured: getSpeechCapability().configured },
  };

  return Response.json(
    {
      ok: healthy,
      service: "shobai",
      status: healthy ? "healthy" : "degraded",
      checks,
      capabilities,
      requestId,
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        [REQUEST_ID_HEADER]: requestId,
      },
    },
  );
}
