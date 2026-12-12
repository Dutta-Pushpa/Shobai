/**
 * Curated pictogram phrases for quick, high-clarity communication.
 *
 * These are NOT Bangla Sign Language signs and NOT a translation tool. No BdSL
 * clip is bundled because sign media needs a Deaf/BdSL reviewer and a licence.
 * Each entry has strict-gated metadata slots for a reviewed clip later; until
 * all four gating fields are populated, the UI renders the pictogram fallback.
 */

export type SignCategory = "needs" | "health" | "daily" | "money" | "directions";

export type SignEntry = {
  id: string;
  bn: string;
  en: string;
  category: SignCategory;
  /** Large visual pictogram; decorative when the text is also shown. */
  pictogram: string;
  /** Authoritative external BdSL dictionary reference (e.g. ishaara.ai). */
  ishaaraReferenceUrl: string;
  /** A reviewed BdSL clip URL (e.g. /bdsl/help.mp4), when one exists. Never invented. */
  bdslVideoUrl: string | null;
  /** Optional poster image URL; falls back to the pictogram when omitted. */
  bdslPosterUrl: string | null;
  /** Optional WebVTT captions URL for the BdSL clip. */
  bdslCaptionsVttUrl: string | null;
  /** Licence or written permission statement for the bundled clip. */
  bdslLicense: string | null;
  /** Name or role of the fluent Deaf/BdSL reviewer who verified the clip. */
  bdslReviewer: string | null;
  /** Sign gloss / visual description of the signed phrase. */
  bdslTranscript: string | null;
  /** True when the bundled clip is an unverified AI-generated demo placeholder. */
  isAiGenerated?: boolean;
  /** Optional 11-character YouTube video ID for privacy-enhanced timestamp embeds. */
  youtubeVideoId?: string;
  /** Integer start timestamp in seconds (>= 0) for YouTube embed. */
  youtubeStartSec?: number;
  /** Integer end timestamp in seconds (> youtubeStartSec) for YouTube embed. */
  youtubeEndSec?: number;
  /** Attribution label for the YouTube channel (e.g. "BRAC", "Grameenphone", "Ahnaf Onnin"). */
  youtubeChannelName?: string;
};

export type VerifiedBdslSignEntry = SignEntry & {
  bdslVideoUrl: string;
  bdslLicense: string;
  bdslReviewer: string;
  bdslTranscript: string;
};

export type VerifiedYoutubeSignEntry = SignEntry & {
  youtubeVideoId: string;
  youtubeStartSec: number;
  youtubeEndSec: number;
  bdslReviewer: string;
  bdslTranscript: string;
};

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Strict 4-field media guard. No <video> element may render unless all four
 * fields (bdslVideoUrl, bdslLicense, bdslReviewer, bdslTranscript) are non-empty.
 */
export function hasVerifiedBdslMedia(
  entry: SignEntry,
): entry is VerifiedBdslSignEntry {
  return (
    hasText(entry.bdslVideoUrl) &&
    hasText(entry.bdslLicense) &&
    hasText(entry.bdslReviewer) &&
    hasText(entry.bdslTranscript)
  );
}

/**
 * Strict guard for privacy-enhanced YouTube timestamp embeds. Requires a valid
 * 11-char video ID, integer timestamps with 0 <= start < end, and non-empty
 * bdslReviewer and bdslTranscript.
 */
export function isVerifiedYoutubeEmbed(
  entry: SignEntry,
): entry is VerifiedYoutubeSignEntry {
  return (
    typeof entry.youtubeVideoId === "string" &&
    YOUTUBE_ID_PATTERN.test(entry.youtubeVideoId) &&
    typeof entry.youtubeStartSec === "number" &&
    typeof entry.youtubeEndSec === "number" &&
    Number.isInteger(entry.youtubeStartSec) &&
    Number.isInteger(entry.youtubeEndSec) &&
    entry.youtubeStartSec >= 0 &&
    entry.youtubeEndSec > entry.youtubeStartSec &&
    hasText(entry.bdslReviewer) &&
    hasText(entry.bdslTranscript)
  );
}

/**
 * Builds a privacy-enhanced youtube-nocookie.com embed URL with explicit start
 * and end timestamps. Never sets autoplay=1.
 */
export function buildYoutubeEmbedUrl(entry: VerifiedYoutubeSignEntry): string {
  return `https://www.youtube-nocookie.com/embed/${entry.youtubeVideoId}?start=${entry.youtubeStartSec}&end=${entry.youtubeEndSec}&rel=0`;
}

export const SIGN_CATEGORIES: Array<{ id: SignCategory | "all"; bn: string; en: string }> = [
  { id: "all", bn: "সব", en: "All" },
  { id: "needs", bn: "প্রয়োজন", en: "Needs" },
  { id: "health", bn: "স্বাস্থ্য", en: "Health" },
  { id: "daily", bn: "দৈনন্দিন", en: "Daily" },
  { id: "money", bn: "টাকা", en: "Money" },
  { id: "directions", bn: "পথ", en: "Directions" },
];

const ISHAARA_URL = "https://ishaara.ai/";

/**
 * Vetted public YouTube BdSL reference video IDs (kept without timestamps until
 * second-by-second start/end offsets are logged and signed off by bdslReviewer):
 * - k6bnLa4YluI (BRAC)
 * - z08yRPKmrHk, ZU9FhWhpu-s, eP4PIQayc90 (Grameenphone)
 * - EQ66-J-8X6A (Ahnaf Onnin)
 */

function entry(
  id: string,
  bn: string,
  en: string,
  category: SignCategory,
  pictogram: string,
  youtubeVideoId: string,
  youtubeChannelName: string,
): SignEntry {
  return {
    id,
    bn,
    en,
    category,
    pictogram,
    ishaaraReferenceUrl: ISHAARA_URL,
    bdslVideoUrl: null,
    bdslPosterUrl: null,
    bdslCaptionsVttUrl: null,
    bdslLicense: null,
    bdslReviewer: "Placeholder — Unverified Timestamps",
    bdslTranscript: `Placeholder YouTube preview for '${en}' / '${bn}' (0s–15s). Exact phrase timestamps pending reviewer sign-off.`,
    isAiGenerated: false,
    youtubeVideoId,
    youtubeStartSec: 0,
    youtubeEndSec: 15,
    youtubeChannelName,
  };
}

export const SIGN_ENTRIES: SignEntry[] = [
  entry("help", "সাহায্য দরকার", "I need help", "needs", "🆘", "k6bnLa4YluI", "BRAC"),
  entry("yes", "হ্যাঁ", "Yes", "needs", "✅", "EQ66-J-8X6A", "Ahnaf Onnin"),
  entry("no", "না", "No", "needs", "❌", "EQ66-J-8X6A", "Ahnaf Onnin"),
  entry("stop", "থামুন", "Please stop", "needs", "✋", "k6bnLa4YluI", "BRAC"),
  entry("slow", "ধীরে বলুন", "Please speak slowly", "needs", "🐢", "z08yRPKmrHk", "Grameenphone"),
  entry("thanks", "ধন্যবাদ", "Thank you", "needs", "🙏", "EQ66-J-8X6A", "Ahnaf Onnin"),
  entry("doctor", "ডাক্তার দরকার", "I need a doctor", "health", "🩺", "k6bnLa4YluI", "BRAC"),
  entry("medicine", "ওষুধ", "Medicine", "health", "💊", "k6bnLa4YluI", "BRAC"),
  entry("pain", "ব্যথা", "Pain", "health", "🤕", "k6bnLa4YluI", "BRAC"),
  entry("emergency", "জরুরি", "Emergency", "health", "🚨", "k6bnLa4YluI", "BRAC"),
  entry("water", "পানি", "Water", "daily", "💧", "ZU9FhWhpu-s", "Grameenphone"),
  entry("food", "খাবার", "Food", "daily", "🍚", "ZU9FhWhpu-s", "Grameenphone"),
  entry("toilet", "টয়লেট কোথায়?", "Where is the toilet?", "daily", "🚻", "eP4PIQayc90", "Grameenphone"),
  entry("name", "আমার নাম…", "My name is…", "daily", "🪪", "EQ66-J-8X6A", "Ahnaf Onnin"),
  entry("money", "টাকা", "Money", "money", "💵", "z08yRPKmrHk", "Grameenphone"),
  entry("price", "দাম কত?", "How much is it?", "money", "🏷️", "z08yRPKmrHk", "Grameenphone"),
  entry("home", "বাড়ি", "Home", "directions", "🏠", "eP4PIQayc90", "Grameenphone"),
  entry("bus", "বাস", "Bus", "directions", "🚌", "eP4PIQayc90", "Grameenphone"),
];

export function filterSigns(
  entries: SignEntry[],
  query: string,
  category: SignCategory | "all",
): SignEntry[] {
  const needle = query.trim().toLocaleLowerCase("bn");
  return entries.filter((entry) => {
    if (category !== "all" && entry.category !== category) return false;
    if (!needle) return true;
    return (
      entry.bn.toLocaleLowerCase("bn").includes(needle) ||
      entry.en.toLocaleLowerCase("en").includes(needle)
    );
  });
}
