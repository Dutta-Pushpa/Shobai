import { NextResponse, type NextRequest } from "next/server";
import { isBrowserTranscriptionEnabled } from "@/lib/stt/browser-policy";
import {
  getBasicAuthStatus,
  isBasicAuthAuthorized,
} from "@/lib/security/basic-auth";

const NO_STORE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

const isDevelopment = process.env.NODE_ENV !== "production";
// The reader's on-device English transcription fallback downloads a Whisper
// model and runs it as WebAssembly, which needs these hosts and
// 'wasm-unsafe-eval'. It is on by default because the reader offers it;
// SHOBAI_BROWSER_TRANSCRIPTION=off removes both from the policy (and the
// reader then reports that no on-device fallback exists).
const isTranscriptionSpikeEnabled =
  isDevelopment ||
  isBrowserTranscriptionEnabled() ||
  process.env.SHOBAI_ENABLE_TRANSCRIPTION_SPIKE === "1";
const transcriptionSpikeScript =
  isTranscriptionSpikeEnabled ? " 'wasm-unsafe-eval'" : "";
const transcriptionSpikeConnect = isTranscriptionSpikeEnabled
  ? " https://huggingface.co https://*.huggingface.co https://hf.co https://*.hf.co https://cdn.jsdelivr.net"
  : "";

function buildContentSecurityPolicy(nonce: string, reportOnly: boolean): string {
  const reportUri = process.env.CSP_REPORT_URI?.trim();
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}${transcriptionSpikeScript}`,
    reportOnly ? "style-src 'self'" : "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self'${isDevelopment ? " ws: wss:" : ""}${transcriptionSpikeConnect}`,
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "frame-src 'self' https://www.youtube-nocookie.com",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (reportOnly && reportUri) {
    directives.push(`report-uri ${reportUri}`);
  }
  return directives.join("; ");
}

function applyCsp(response: NextResponse, nonce: string): NextResponse {
  response.headers.set(
    "Content-Security-Policy",
    buildContentSecurityPolicy(nonce, false),
  );
  if (process.env.CSP_REPORT_URI?.trim()) {
    response.headers.set(
      "Content-Security-Policy-Report-Only",
      buildContentSecurityPolicy(nonce, true),
    );
  }
  return response;
}

function nextWithNonce(request: NextRequest, nonce: string): NextResponse {
  const requestHeaders = new Headers(request.headers);
  // Next.js reads the nonce from the request's CSP header when rendering its
  // own script tags. Set it before the response is produced, then send the same
  // policy back to the browser.
  requestHeaders.set(
    "content-security-policy",
    buildContentSecurityPolicy(nonce, false),
  );
  // Overwrite any client-supplied value so app code can trust this header.
  requestHeaders.set("x-nonce", nonce);
  return applyCsp(
    NextResponse.next({ request: { headers: requestHeaders } }),
    nonce,
  );
}

export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID().replace(/-/g, "");

  // Keep the health check available to the hosting platform without exposing
  // any application data. All other paths are gated when basic auth is enabled.
  if (
    request.nextUrl.pathname === "/api/health" ||
    request.nextUrl.pathname === "/api/ping"
  ) {
    return nextWithNonce(request, nonce);
  }

  const status = getBasicAuthStatus();
  if (status.state === "disabled") return nextWithNonce(request, nonce);

  if (status.state === "misconfigured") {
    return applyCsp(
      new NextResponse(
        "Access control is misconfigured. Set both SHOBAI_BASIC_AUTH_USER and SHOBAI_BASIC_AUTH_PASSWORD, or neither.",
        {
          status: 503,
          headers: {
            ...NO_STORE_HEADERS,
            "content-type": "text/plain; charset=utf-8",
          },
        },
      ),
      nonce,
    );
  }

  if (
    !isBasicAuthAuthorized(
      request.headers.get("authorization"),
      status.credentials,
    )
  ) {
    return applyCsp(
      new NextResponse("Authentication required.", {
        status: 401,
        headers: {
          ...NO_STORE_HEADERS,
          "content-type": "text/plain; charset=utf-8",
          "www-authenticate": 'Basic realm="Shobai", charset="UTF-8"',
        },
      }),
      nonce,
    );
  }

  return nextWithNonce(request, nonce);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|icons/|brand/|robots.txt|sitemap.xml).*)",
  ],
};
