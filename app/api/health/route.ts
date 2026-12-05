import { randomUUID } from "node:crypto";
import { REQUEST_ID_HEADER } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(): Response {
  const requestId = randomUUID();
  return Response.json(
    {
      ok: true,
      service: "shobai",
      status: "healthy",
      requestId,
    },
    {
      status: 200,
      headers: {
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        [REQUEST_ID_HEADER]: requestId,
      },
    },
  );
}
