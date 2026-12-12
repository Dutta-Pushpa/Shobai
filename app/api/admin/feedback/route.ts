import { randomUUID } from "node:crypto";
import { getFeedbackSummary } from "@/lib/api/feedback-handler";
import {
  getBasicAuthStatus,
  isBasicAuthAuthorized,
} from "@/lib/security/basic-auth";

const NO_STORE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Read-only feedback counts (kinds, ratings, areas). Comments are never
 * aggregated here; they only reach the optional FEEDBACK_WEBHOOK_URL.
 */
export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const status = getBasicAuthStatus();
  if (status.state !== "enabled") {
    return new Response(
      "Admin endpoints require basic authentication to be configured.",
      {
        status: 503,
        headers: {
          ...NO_STORE_HEADERS,
          "content-type": "text/plain; charset=utf-8",
          "x-request-id": requestId,
        },
      },
    );
  }
  if (!isBasicAuthAuthorized(request.headers.get("authorization"), status.credentials)) {
    return new Response("Authentication required.", {
      status: 401,
      headers: {
        ...NO_STORE_HEADERS,
        "content-type": "text/plain; charset=utf-8",
        "x-request-id": requestId,
        "www-authenticate": 'Basic realm="Shobai Admin", charset="UTF-8"',
      },
    });
  }
  const summary = await getFeedbackSummary();
  return Response.json(
    { ok: true, requestId, summary },
    { status: 200, headers: { ...NO_STORE_HEADERS, "x-request-id": requestId } },
  );
}
