import { describe, expect, it } from "vitest";
import {
  DEFAULT_CARDS,
  MAX_CARD_TEXT_CHARS,
  createCustomCard,
  filterCards,
  parseStoredCards,
  serializeCustomCards,
} from "@/lib/communication/cards";

describe("communication cards", () => {
  it("creates a trimmed custom card within the bound", () => {
    expect(createCustomCard("  I need water.  ", "en", "card-1")).toEqual({
      id: "card-1",
      text: "I need water.",
      language: "en",
      custom: true,
    });
    expect(
      createCustomCard("a".repeat(MAX_CARD_TEXT_CHARS + 1), "en", "card-2"),
    ).toBeNull();
    expect(createCustomCard("   ", "en", "card-3")).toBeNull();
  });

  it("round-trips only custom cards and keeps language labels", () => {
    const custom = createCustomCard("আমার পানি দরকার।", "bn", "card-1");
    const stored = serializeCustomCards([...DEFAULT_CARDS, custom!]);
    const parsed = parseStoredCards(stored);

    expect(parsed).toEqual([custom]);
  });

  it("rejects invalid, oversized, and duplicate stored cards", () => {
    expect(parseStoredCards("not json")).toEqual([]);
    expect(parseStoredCards(JSON.stringify({ version: 1, cards: [] }))).toEqual(
      [],
    );
    expect(
      parseStoredCards(
        JSON.stringify({
          version: 1,
          cards: [
            { id: "same", text: "First", language: "en" },
            { id: "same", text: "Second", language: "en" },
            { id: "long", text: "a".repeat(MAX_CARD_TEXT_CHARS + 1), language: "en" },
          ],
        }),
      ),
    ).toEqual([{ id: "same", text: "First", language: "en", custom: true }]);
  });

  it("filters by language and a case-insensitive query", () => {
    const custom = createCustomCard("Need water", "en", "card-water");
    const cards = [...DEFAULT_CARDS, custom!];

    expect(filterCards(cards, "bn").every((card) => card.language === "bn")).toBe(
      true,
    );
    expect(filterCards(cards, "en", "WATER").map((card) => card.id)).toEqual([
      "card-water",
    ]);
    expect(filterCards(cards, "all", "ধীরে").map((card) => card.id)).toEqual([
      "default-bn-slow",
    ]);
  });
});
