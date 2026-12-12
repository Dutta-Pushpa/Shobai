import { logPing } from "@/lib/ops/ping-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

/**
 * Cheap liveness endpoint for uptime monitors (for example cron-job.org) and
 * the platform health probe. It loads no PDF/OCR modules, needs no auth, and
 * returns nothing sensitive. Use /api/health for the full readiness check.
 */
export async function GET(request: Request): Promise<Response> {
  logPing("/api/ping", request);
  return Response.json({ ok: true, service: "shobai" }, { headers: HEADERS });
}

export async function HEAD(request: Request): Promise<Response> {
  logPing("/api/ping", request);
  return new Response(null, { status: 200, headers: HEADERS });
}
