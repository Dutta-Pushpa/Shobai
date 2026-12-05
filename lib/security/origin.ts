import { AppError } from "@/lib/errors";

type Environment = Record<string, string | undefined>;

function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function configuredAllowedOrigins(
  env: Environment = process.env,
): string[] {
  return Array.from(
    new Set(
      (env.ALLOWED_ORIGINS ?? "")
        .split(",")
        .map(normalizeOrigin)
        .filter((origin): origin is string => Boolean(origin)),
    ),
  );
}

function requestOrigins(request: Request): Set<string> {
  const origins = new Set<string>();
  const requestUrl = new URL(request.url);
  origins.add(requestUrl.origin);

  const host = request.headers.get("host")?.trim();
  if (!host) return origins;

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const protocol =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : requestUrl.protocol.replace(":", "");

  origins.add(`${protocol}://${host}`);
  return origins;
}

/**
 * Same-origin browser requests and non-browser requests without an Origin
 * header are accepted. A supplied Origin must match the public request origin
 * or an explicit ALLOWED_ORIGINS entry. This prevents another site from using
 * the processing endpoints as an anonymous proxy.
 *
 * Deploy behind a trusted proxy that sets Host and X-Forwarded-Proto. If the
 * public origin differs from the request URL, set ALLOWED_ORIGINS explicitly.
 */
export function isAllowedRequestOrigin(
  request: Request,
  env: Environment = process.env,
): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  if (origin === "null") return false;

  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;

  const allowed = requestOrigins(request);
  for (const configured of configuredAllowedOrigins(env)) {
    allowed.add(configured);
  }
  return allowed.has(normalized);
}

export function assertAllowedRequestOrigin(request: Request): void {
  if (!isAllowedRequestOrigin(request)) {
    throw new AppError("FORBIDDEN_ORIGIN");
  }
}
