import { NextResponse, type NextRequest } from "next/server";
import {
  getBasicAuthStatus,
  isBasicAuthAuthorized,
} from "@/lib/security/basic-auth";

const NO_STORE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

export function proxy(request: NextRequest) {
  // Keep the health check available to the hosting platform without exposing
  // any application data. All other paths are gated when basic auth is enabled.
  if (request.nextUrl.pathname === "/api/health") {
    return NextResponse.next();
  }

  const status = getBasicAuthStatus();
  if (status.state === "disabled") return NextResponse.next();

  if (status.state === "misconfigured") {
    return new NextResponse(
      "Access control is misconfigured. Set both SHOBAI_BASIC_AUTH_USER and SHOBAI_BASIC_AUTH_PASSWORD, or neither.",
      {
        status: 503,
        headers: { ...NO_STORE_HEADERS, "content-type": "text/plain; charset=utf-8" },
      },
    );
  }

  if (
    !isBasicAuthAuthorized(
      request.headers.get("authorization"),
      status.credentials,
    )
  ) {
    return new NextResponse("Authentication required.", {
      status: 401,
      headers: {
        ...NO_STORE_HEADERS,
        "content-type": "text/plain; charset=utf-8",
        "www-authenticate": 'Basic realm="Shobai", charset="UTF-8"',
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)",
  ],
};
