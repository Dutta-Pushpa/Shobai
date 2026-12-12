/**
 * Writes one "[ping]" line to stdout so keep-alive traffic is visible in the
 * hosting log (Render shows stdout only; `next start` prints no access log).
 * Throttled so a frequent monitor cannot flood the log. Logs only a timestamp
 * and a truncated user agent, never an IP address.
 */
const MIN_INTERVAL_MS = 60_000;
let lastLoggedAt = Number.NEGATIVE_INFINITY;

export function logPing(source: string, request: Request, now = Date.now()): boolean {
  if (now - lastLoggedAt < MIN_INTERVAL_MS) return false;
  lastLoggedAt = now;
  const agent = (request.headers.get("user-agent") ?? "unknown")
    // Keep the line single-line and bounded.
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 60);
  console.log(`[ping] ${new Date(now).toISOString()} ${source} ua=${agent}`);
  return true;
}

/** Test helper: forget the last log time. */
export function resetPingLog(): void {
  lastLoggedAt = Number.NEGATIVE_INFINITY;
}
