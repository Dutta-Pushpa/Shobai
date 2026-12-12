/**
 * Deterministic Bangla/English voice-command parser for the local business
 * ledger. It never guesses an intent from an LLM: every field comes from an
 * explicit token, and anything missing is reported so the person can correct
 * it before saving.
 */

export type LedgerIntent = "sale" | "purchase" | "stock" | "price";

export type VoiceDraft = {
  intent: LedgerIntent | null;
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number | null;
  confidence: "high" | "medium" | "low";
  missing: Array<"intent" | "item" | "quantity" | "amount">;
  notes: string[];
  rawText: string;
};

const NUMBER_WORDS: Record<string, number> = {
  শূন্য: 0,
  এক: 1,
  দুই: 2,
  দু: 2,
  তিন: 3,
  চার: 4,
  পাঁচ: 5,
  ছয়: 6,
  সাত: 7,
  আট: 8,
  নয়: 9,
  দশ: 10,
  এগারো: 11,
  এগার: 11,
  বারো: 12,
  তেরো: 13,
  চৌদ্দ: 14,
  পনেরো: 15,
  পনের: 15,
  ষোল: 16,
  সতেরো: 17,
  আঠারো: 18,
  উনিশ: 19,
  বিশ: 20,
  একুশ: 21,
  বাইশ: 22,
  তেইশ: 23,
  চব্বিশ: 24,
  পঁচিশ: 25,
  ছাব্বিশ: 26,
  সাতাশ: 27,
  আঠাশ: 28,
  ঊনত্রিশ: 29,
  ত্রিশ: 30,
  একত্রিশ: 31,
  বত্রিশ: 32,
  তেত্রিশ: 33,
  চৌত্রিশ: 34,
  পঁয়ত্রিশ: 35,
  ছত্রিশ: 36,
  সাঁইত্রিশ: 37,
  আটত্রিশ: 38,
  ঊনচল্লিশ: 39,
  চল্লিশ: 40,
  একচল্লিশ: 41,
  বিয়াল্লিশ: 42,
  তেতাল্লিশ: 43,
  চুয়াল্লিশ: 44,
  পঁয়তাল্লিশ: 45,
  ছেচল্লিশ: 46,
  সাতচল্লিশ: 47,
  আটচল্লিশ: 48,
  ঊনপঞ্চাশ: 49,
  পঞ্চাশ: 50,
  একান্ন: 51,
  বায়ান্ন: 52,
  তিপ্পান্ন: 53,
  চুয়ান্ন: 54,
  পঞ্চান্ন: 55,
  ছাপ্পান্ন: 56,
  সাতান্ন: 57,
  আটান্ন: 58,
  ঊনষাট: 59,
  ষাট: 60,
  একষট্টি: 61,
  বাষট্টি: 62,
  তেষট্টি: 63,
  চৌষট্টি: 64,
  পঁয়ষট্টি: 65,
  ছেষট্টি: 66,
  সাতষট্টি: 67,
  আটষট্টি: 68,
  ঊনসত্তর: 69,
  সত্তর: 70,
  একাত্তর: 71,
  বাহাত্তর: 72,
  তিয়াত্তর: 73,
  চুয়াত্তর: 74,
  পঁচাত্তর: 75,
  ছিয়াত্তর: 76,
  সাতাত্তর: 77,
  আটাত্তর: 78,
  ঊনআশি: 79,
  আশি: 80,
  একাশি: 81,
  বিরাশি: 82,
  তিরাশি: 83,
  চুরাশি: 84,
  পঁচাশি: 85,
  ছিয়াশি: 86,
  সাতাশি: 87,
  আটাশি: 88,
  ঊননব্বই: 89,
  নব্বই: 90,
  একানব্বই: 91,
  বিরানব্বই: 92,
  তিরানব্বই: 93,
  চুরানব্বই: 94,
  পঁচানব্বই: 95,
  ছিয়ানব্বই: 96,
  সাতানব্বই: 97,
  আটানব্বই: 98,
  নিরানব্বই: 99,
  একশো: 100,
  একশ: 100,
  শত: 100,
  শ: 100,
  দুইশো: 200,
  দুইশ: 200,
  তিনশো: 300,
  তিনশ: 300,
  চারশো: 400,
  চারশ: 400,
  পাঁচশো: 500,
  পাঁচশ: 500,
  ছয়শো: 600,
  ছয়শ: 600,
  সাতশো: 700,
  সাতশ: 700,
  আটশো: 800,
  আটশ: 800,
  নয়শো: 900,
  নয়শ: 900,
  হাজার: 1000,
  লক্ষ: 100_000,
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  thousand: 1000,
  lakh: 100_000,
};

const SCALE_WORDS = new Set(["শত", "শ", "hundred", "হাজার", "thousand", "লক্ষ", "lakh"]);

const QUANTITY_UNITS: Record<string, string> = {
  কেজি: "kg",
  কিলো: "kg",
  কিলোগ্রাম: "kg",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  kilo: "kg",
  গ্রাম: "g",
  gram: "g",
  grams: "g",
  g: "g",
  লিটার: "L",
  লিটা: "L",
  liter: "L",
  litre: "L",
  liters: "L",
  litres: "L",
  l: "L",
  মিলি: "ml",
  ml: "ml",
  পিস: "piece",
  টি: "piece",
  টা: "piece",
  piece: "piece",
  pieces: "piece",
  pcs: "piece",
  প্যাকেট: "packet",
  packet: "packet",
  packets: "packet",
  ডজন: "dozen",
  dozen: "dozen",
  বস্তা: "bag",
  bag: "bag",
  bags: "bag",
  টন: "ton",
  ton: "ton",
  মন: "maund",
  সের: "seer",
};

const CURRENCY_WORDS = new Set([
  "টাকা",
  "টাকায়",
  "টাকার",
  "taka",
  "tk",
  "৳",
]);

const INTENT_WORDS: Record<LedgerIntent, Set<string>> = {
  sale: new Set(["বিক্রি", "বিক্রির", "বিক্রিতে", "বিক্রয়", "বেচা", "বেচলাম", "বেচেছি", "বেচে", "বেচলেন", "sold", "sell", "sale"]),
  purchase: new Set(["কিনলাম", "কিনেছি", "কিনি", "কেনা", "ক্রয়", "কিনলেন", "bought", "buy", "purchase"]),
  stock: new Set(["স্টক", "স্টকে", "মজুদ", "মজুদে", "আছে", "রয়েছে", "stock", "inventory", "remaining"]),
  price: new Set(["দাম", "দামে", "দামের", "রেট", "রেটে", "মূল্য", "মূল্যে", "price", "rate"]),
};

const FILLERS = new Set([
  "আমি",
  "আমরা",
  "আজ",
  "এখন",
  "এই",
  "ওই",
  "একটা",
  "একটি",
  "একটু",
  "করে",
  "করলাম",
  "করেছি",
  "করলেন",
  "হলো",
  "হয়",
  "এর",
  "ওর",
  "দিয়ে",
  "থেকে",
  "জন্য",
  "please",
  "today",
  "now",
  "i",
  "we",
  "for",
  "the",
  "a",
  "an",
  "of",
  "and",
  "with",
  "to",
  "from",
]);

const INTENT_LABELS: Record<LedgerIntent, string> = {
  sale: "sale",
  purchase: "purchase",
  stock: "stock check",
  price: "price check",
};

function tokenize(text: string): string[] {
  const normalized = text
    .replace(/৳/gu, " টাকা ")
    .replace(/\u09F3/gu, " টাকা ")
    .replace(/\s+/gu, " ")
    .trim();
  return normalized.match(/[\p{L}\p{M}]+|\p{Nd}+(?:[.,]\p{Nd}+)?/gu) ?? [];
}

function toAsciiDigits(value: string): string {
  return value.replace(/[\u09E6-\u09EF]/gu, (digit) =>
    String(digit.codePointAt(0)! - 0x09e6),
  );
}

function numericValue(token: string): number | null {
  const digits = toAsciiDigits(token);
  // Strip Indian/South-Asian (1,20,000) or Western (1,200) thousands commas
  // before treating a remaining comma as a decimal separator (e.g. 12,5).
  const normalized = /^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d+)?$/.test(
    digits,
  )
    ? digits.replace(/,/gu, "")
    : digits.replace(/,/gu, ".");
  if (!/^\p{Nd}+(?:\.\p{Nd}+)?$/u.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

type NumberPhrase = { value: number; length: number };

/**
 * Reads a number phrase starting at `tokens[index]`, e.g. "একশো বিশ" (120),
 * "দুই হাজার পাঁচশো" (2500), or "2 kg" (2, leaving kg unconsumed).
 */
function readNumberAt(tokens: string[], index: number): NumberPhrase | null {
  let total = 0;
  let current = 0;
  let consumed = 0;
  let sawNumber = false;

  for (let i = index; i < tokens.length; i += 1) {
    const token = tokens[i].toLocaleLowerCase("bn");
    const direct = numericValue(token);
    const word = NUMBER_WORDS[token];

    if (direct !== null) {
      if (sawNumber) break;
      current += direct;
      consumed += 1;
      sawNumber = true;
      continue;
    }
    if (word === undefined) break;

    if (SCALE_WORDS.has(token)) {
      if (token === "শত" || token === "শ" || token === "hundred") {
        current = (current || 1) * 100;
      } else {
        const scale = word;
        total += (current || 1) * scale;
        current = 0;
      }
    } else {
      current += word;
    }
    consumed += 1;
    sawNumber = true;
  }

  if (!sawNumber || consumed === 0) return null;
  const value = total + current;
  return Number.isFinite(value) ? { value, length: consumed } : null;
}

function detectIntent(tokens: string[]): LedgerIntent | null {
  for (const intent of ["sale", "purchase", "stock", "price"] as LedgerIntent[]) {
    if (tokens.some((token) => INTENT_WORDS[intent].has(token))) return intent;
  }
  return null;
}

function canonicalUnit(token: string): string | null {
  return QUANTITY_UNITS[token] ?? null;
}

/**
 * Parses a spoken or typed ledger command. Returns null for empty input.
 * Fields that could not be found are listed in `missing`; they are never
 * invented.
 */
export function parseVoiceCommand(rawText: string): VoiceDraft | null {
  const tokens = tokenize(rawText);
  if (tokens.length === 0) return null;

  const lower = tokens.map((token) => token.toLocaleLowerCase("bn"));
  const intent = detectIntent(lower);
  const consumed = new Set<number>();
  const notes: string[] = [];

  let quantity: number | null = null;
  let unit: string | null = null;
  let amount: number | null = null;
  let inferredAmount = false;

  for (let i = 0; i < tokens.length; i += 1) {
    if (consumed.has(i)) continue;
    const phrase = readNumberAt(tokens, i);
    if (!phrase) continue;

    const nextIndex = i + phrase.length;
    const next = lower[nextIndex];

    if (next && QUANTITY_UNITS[next]) {
      if (quantity === null) {
        quantity = phrase.value;
        unit = canonicalUnit(next);
      }
      consumed.add(nextIndex);
      for (let offset = 0; offset < phrase.length; offset += 1) consumed.add(i + offset);
      continue;
    }
    if (next && CURRENCY_WORDS.has(next)) {
      if (amount === null) amount = phrase.value;
      consumed.add(nextIndex);
      for (let offset = 0; offset < phrase.length; offset += 1) consumed.add(i + offset);
      continue;
    }

    // A bare number with no unit is kept as an amount only when the intent is
    // a sale/purchase/price and no explicit amount was found. This is recorded
    // as an inference, not a silent guess.
    if (amount === null && intent !== "stock") {
      amount = phrase.value;
      inferredAmount = true;
    }
    for (let offset = 0; offset < phrase.length; offset += 1) consumed.add(i + offset);
  }

  const intentWords = new Set(
    intent ? [...INTENT_WORDS[intent]] : Object.values(INTENT_WORDS).flatMap((set) => [...set]),
  );

  const itemTokens = tokens.filter((token, index) => {
    const normalized = lower[index];
    if (consumed.has(index)) return false;
    if (intentWords.has(normalized)) return false;
    if (FILLERS.has(normalized)) return false;
    if (QUANTITY_UNITS[normalized] || CURRENCY_WORDS.has(normalized)) return false;
    return true;
  });

  const item = itemTokens.join(" ").replace(/\s+/gu, " ").trim().slice(0, 120);
  if (inferredAmount) {
    notes.push("The amount came from a number without a currency word. Check it.");
  }
  if (intent === "stock" && quantity !== null && unit === null) {
    notes.push("The unit for this quantity is missing.");
  }
  if (intent === null) {
    notes.push("The command did not say whether this is a sale, purchase, stock check, or price.");
  }

  const missing: VoiceDraft["missing"] = [];
  if (!intent) missing.push("intent");
  if (!item) missing.push("item");
  if ((intent === "sale" || intent === "purchase" || intent === "stock") && quantity === null) {
    missing.push("quantity");
  }
  if (intent === "sale" || intent === "purchase" || intent === "price") {
    if (amount === null) missing.push("amount");
  }
  if (intent !== null && quantity !== null && unit === null) {
    notes.push("Choose a unit before saving.");
  }

  const confidence: VoiceDraft["confidence"] =
    intent && item && missing.length === 0
      ? "high"
      : intent && item
        ? "medium"
        : "low";

  return {
    intent,
    item,
    quantity,
    unit,
    amount,
    confidence,
    missing,
    notes,
    rawText,
  };
}

export function describeIntent(intent: LedgerIntent): string {
  return INTENT_LABELS[intent];
}
