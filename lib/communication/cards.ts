import { z } from "zod";
import type {
  CommunicationCard,
  CommunicationFilter,
  CommunicationLanguage,
} from "@/types/communication";

export const COMMUNICATION_STORAGE_KEY = "shobai.communication.v1";
export const MAX_CUSTOM_CARDS = 40;
export const MAX_CARD_TEXT_CHARS = 120;

const customCardSchema = z.strictObject({
  id: z.string().min(1).max(80),
  text: z.string().trim().min(1).max(MAX_CARD_TEXT_CHARS),
  language: z.enum(["bn", "en"]),
});

const storedStateSchema = z.strictObject({
  version: z.literal(1),
  cards: z.array(z.unknown()).max(MAX_CUSTOM_CARDS),
});

export const DEFAULT_CARDS: CommunicationCard[] = [
  {
    id: "default-en-help",
    text: "I need help.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-help",
    text: "আমার সাহায্য দরকার।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-slow",
    text: "Please speak slowly.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-slow",
    text: "অনুগ্রহ করে ধীরে বলুন।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-break",
    text: "I need a break.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-break",
    text: "আমার একটু বিশ্রাম দরকার।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-yes",
    text: "Yes.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-yes",
    text: "হ্যাঁ।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-no",
    text: "No.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-no",
    text: "না।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-write",
    text: "Please write it down.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-write",
    text: "অনুগ্রহ করে লিখে দিন।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-understand",
    text: "I don't understand.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-understand",
    text: "আমি বুঝতে পারিনি।",
    language: "bn",
    custom: false,
  },
  {
    id: "default-en-thanks",
    text: "Thank you.",
    language: "en",
    custom: false,
  },
  {
    id: "default-bn-thanks",
    text: "ধন্যবাদ।",
    language: "bn",
    custom: false,
  },
];

export function createCustomCard(
  text: string,
  language: CommunicationLanguage,
  id: string,
): CommunicationCard | null {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_CARD_TEXT_CHARS) return null;
  return {
    id,
    text: trimmed,
    language,
    custom: true,
  };
}

export function parseStoredCards(raw: string | null): CommunicationCard[] {
  if (!raw) return [];

  const defaultIds = new Set(DEFAULT_CARDS.map((card) => card.id));

  try {
    const parsed = storedStateSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];

    const seen = new Set<string>();
    const cards: CommunicationCard[] = [];
    for (const rawCard of parsed.data.cards) {
      const card = customCardSchema.safeParse(rawCard);
      if (!card.success || seen.has(card.data.id)) continue;
      if (defaultIds.has(card.data.id)) continue;
      seen.add(card.data.id);
      cards.push({ ...card.data, custom: true });
    }
    return cards;
  } catch {
    return [];
  }
}

export function serializeCustomCards(cards: CommunicationCard[]): string {
  return JSON.stringify({
    version: 1,
    cards: cards
      .filter((card) => card.custom)
      .map(({ id, text, language }) => ({ id, text, language })),
  });
}

export function filterCards(
  cards: CommunicationCard[],
  language: CommunicationFilter,
  query = "",
): CommunicationCard[] {
  const normalized = query.trim().toLocaleLowerCase();
  return cards.filter((card) => {
    if (language !== "all" && card.language !== language) return false;
    if (!normalized) return true;
    return card.text.toLocaleLowerCase().includes(normalized);
  });
}
