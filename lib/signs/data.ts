/**
 * Curated pictogram phrases for quick, high-clarity communication.
 *
 * These are NOT Bangla Sign Language signs and NOT a translation tool. No BdSL
 * clip is bundled because sign media needs a Deaf/BdSL reviewer and a licence.
 * Each entry has room for a reviewed clip later; until then the UI labels the
 * board as pictograms, not signs.
 */

export type SignCategory = "needs" | "health" | "daily" | "money" | "directions";

export type SignEntry = {
  id: string;
  bn: string;
  en: string;
  category: SignCategory;
  /** Large visual pictogram; decorative when the text is also shown. */
  pictogram: string;
  /** A reviewed BdSL clip URL, when one exists. Never invented. */
  bdslVideoUrl: string | null;
};

export const SIGN_CATEGORIES: Array<{ id: SignCategory | "all"; bn: string; en: string }> = [
  { id: "all", bn: "সব", en: "All" },
  { id: "needs", bn: "প্রয়োজন", en: "Needs" },
  { id: "health", bn: "স্বাস্থ্য", en: "Health" },
  { id: "daily", bn: "দৈনন্দিন", en: "Daily" },
  { id: "money", bn: "টাকা", en: "Money" },
  { id: "directions", bn: "পথ", en: "Directions" },
];

export const SIGN_ENTRIES: SignEntry[] = [
  { id: "help", bn: "সাহায্য দরকার", en: "I need help", category: "needs", pictogram: "🆘", bdslVideoUrl: null },
  { id: "yes", bn: "হ্যাঁ", en: "Yes", category: "needs", pictogram: "✅", bdslVideoUrl: null },
  { id: "no", bn: "না", en: "No", category: "needs", pictogram: "❌", bdslVideoUrl: null },
  { id: "stop", bn: "থামুন", en: "Please stop", category: "needs", pictogram: "✋", bdslVideoUrl: null },
  { id: "slow", bn: "ধীরে বলুন", en: "Please speak slowly", category: "needs", pictogram: "🐢", bdslVideoUrl: null },
  { id: "thanks", bn: "ধন্যবাদ", en: "Thank you", category: "needs", pictogram: "🙏", bdslVideoUrl: null },
  { id: "doctor", bn: "ডাক্তার দরকার", en: "I need a doctor", category: "health", pictogram: "🩺", bdslVideoUrl: null },
  { id: "medicine", bn: "ওষুধ", en: "Medicine", category: "health", pictogram: "💊", bdslVideoUrl: null },
  { id: "pain", bn: "ব্যথা", en: "Pain", category: "health", pictogram: "🤕", bdslVideoUrl: null },
  { id: "emergency", bn: "জরুরি", en: "Emergency", category: "health", pictogram: "🚨", bdslVideoUrl: null },
  { id: "water", bn: "পানি", en: "Water", category: "daily", pictogram: "💧", bdslVideoUrl: null },
  { id: "food", bn: "খাবার", en: "Food", category: "daily", pictogram: "🍚", bdslVideoUrl: null },
  { id: "toilet", bn: "টয়লেট কোথায়?", en: "Where is the toilet?", category: "daily", pictogram: "🚻", bdslVideoUrl: null },
  { id: "name", bn: "আমার নাম…", en: "My name is…", category: "daily", pictogram: "🪪", bdslVideoUrl: null },
  { id: "money", bn: "টাকা", en: "Money", category: "money", pictogram: "💵", bdslVideoUrl: null },
  { id: "price", bn: "দাম কত?", en: "How much is it?", category: "money", pictogram: "🏷️", bdslVideoUrl: null },
  { id: "home", bn: "বাড়ি", en: "Home", category: "directions", pictogram: "🏠", bdslVideoUrl: null },
  { id: "bus", bn: "বাস", en: "Bus", category: "directions", pictogram: "🚌", bdslVideoUrl: null },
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
