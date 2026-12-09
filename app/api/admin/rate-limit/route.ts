import { randomUUID } from "node:crypto";
import { resetRateLimits } from "@/lib/security/rate-limit";
import {
  getBasicAuthStatus,
  isBasicAuthAuthorized,
} from "@/lib/security/basic-auth";
import { isAllowedRequestOrigin } from "@/lib/security/origin";

const NO_STORE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

function unauthorized() {
  return new Response("Authentication required.", {
    status: 401,
    headers: {
      ...NO_STORE_HEADERS,
      "content-type": "text/plain; charset=utf-8",
      "www-authenticate": 'Basic realm="Shobai Admin", charset="UTF-8"',
    },
  });
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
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

  if (
    !isBasicAuthAuthorized(
      request.headers.get("authorization"),
      status.credentials,
    )
  ) {
    return unauthorized();
  }

  if (!isAllowedRequestOrigin(request)) {
    return new Response("Forbidden origin.", {
      status: 403,
      headers: {
        ...NO_STORE_HEADERS,
        "content-type": "text/plain; charset=utf-8",
        "x-request-id": requestId,
      },
    });
  }

  const reset = await resetRateLimits();

  return Response.json(
    {
      ok: true,
      requestId,
      sharedStore: reset.sharedStore,
      message:
        reset.sharedStore === "cleared"
          ? "Local and shared rate limits reset."
          : reset.sharedStore === "failed"
            ? "Local rate limits reset, but shared-store cleanup failed."
            : "Local rate limits reset; no shared store is configured.",
    },
    {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "x-request-id": requestId,
      },
    },
  );
}