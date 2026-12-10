/**
 * Small wrappers around browser APIs that are not available everywhere.
 * Each one detects support first and degrades to a working fallback, so UI
 * code never has to guess what the current browser can do.
 */

/**
 * Copies text. Uses the async Clipboard API when the page is a secure context,
 * otherwise a hidden textarea and `execCommand("copy")` (older browsers, plain
 * HTTP on a LAN). Resolves to false when neither works.
 */
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or document not focused: try the fallback below.
    }
  }
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  area.remove();
  return copied;
}

export function canShare(data: ShareData): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    (typeof navigator.canShare !== "function" || navigator.canShare(data))
  );
}

export type ShareOutcome = "shared" | "cancelled" | "unsupported" | "failed";

/** Opens the system share sheet (phones, Safari, Edge, Chrome on Windows/ChromeOS). */
export async function shareContent(data: ShareData): Promise<ShareOutcome> {
  if (!canShare(data)) return "unsupported";
  try {
    await navigator.share(data);
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
  }
}

type WakeLockHandle = { release: () => Promise<void> };

/**
 * Keeps the screen on while audio is being read aloud, so phones do not lock
 * and stop speech mid-document. Returns a release function; does nothing where
 * the Screen Wake Lock API is unsupported or refused (e.g. low battery).
 */
export async function keepScreenOn(): Promise<() => void> {
  const wakeLock = (navigator as Navigator & {
    wakeLock?: { request: (type: "screen") => Promise<WakeLockHandle> };
  }).wakeLock;
  if (!wakeLock || document.visibilityState !== "visible") return () => undefined;
  try {
    const handle = await wakeLock.request("screen");
    return () => void handle.release().catch(() => undefined);
  } catch {
    return () => undefined;
  }
}

const PASTEABLE_TYPES = new Set(["application/pdf", "image/png", "image/jpeg"]);

/** Returns the first pasted PDF/PNG/JPEG file, if the clipboard holds one. */
export function pastedFile(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind === "file" && PASTEABLE_TYPES.has(item.type)) {
      const file = item.getAsFile();
      if (file) {
        // Screenshots arrive as "image.png"; give them a clearer name.
        return file.name && file.name !== "image.png"
          ? file
          : new File([file], `pasted-image-${Date.now()}.${item.type === "image/jpeg" ? "jpg" : "png"}`, {
              type: item.type,
            });
      }
    }
  }
  return null;
}
