import { randomUUID } from "node:crypto";
import { REQUEST_ID_HEADER } from "@/lib/config";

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

export async function GET(): Promise<Response> {
  const requestId = randomUUID();

  const [pdf, ocr, canvas] = await Promise.all([
    moduleCheck(() => import("unpdf")),
    moduleCheck(() => import("tesseract.js")),
    moduleCheck(() => import("@napi-rs/canvas")),
  ]);
  const checks = { pdf, ocr, canvas };
  const healthy = Object.values(checks).every((status) => status === "ok");

  return Response.json(
    {
      ok: healthy,
      service: "shobai",
      status: healthy ? "healthy" : "degraded",
      checks,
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
