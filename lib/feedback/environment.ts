import type { FeedbackEnvironment } from "@/lib/validation/feedback";

/** Reduces a user agent to a browser family. Nothing more specific is kept. */
export function browserFamily(userAgent: string): FeedbackEnvironment["browser"] {
  const ua = userAgent.toLowerCase();
  if (ua.includes("samsungbrowser")) return "samsung";
  if (ua.includes("edg/")) return "edge";
  if (ua.includes("firefox/") || ua.includes("fxios")) return "firefox";
  if (ua.includes("chrome/") || ua.includes("crios")) return "chrome";
  if (ua.includes("safari/")) return "safari";
  return "other";
}

export function viewportClass(width: number): FeedbackEnvironment["viewport"] {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

/** Keeps only the route (no query or hash), constrained to the schema's shape. */
export function safePage(pathname: string): string {
  const cleaned = pathname.toLowerCase().replace(/[^a-z/-]/g, "").slice(0, 41);
  return cleaned.startsWith("/") ? cleaned : "/";
}

export function collectEnvironment(uiLanguage: "bn" | "en"): FeedbackEnvironment {
  return {
    page: safePage(window.location.pathname),
    browser: browserFamily(window.navigator.userAgent),
    viewport: viewportClass(window.innerWidth),
    uiLanguage,
  };
}
