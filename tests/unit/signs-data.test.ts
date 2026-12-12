import { describe, expect, it } from "vitest";
import {
  filterSigns,
  SIGN_CATEGORIES,
  SIGN_ENTRIES,
  type SignEntry,
} from "@/lib/signs/data";

describe("sign and pictogram data", () => {
  it("has a curated set of 10–20 unique phrases", () => {
    expect(SIGN_ENTRIES.length).toBeGreaterThanOrEqual(10);
    expect(SIGN_ENTRIES.length).toBeLessThanOrEqual(20);
    expect(new Set(SIGN_ENTRIES.map((entry) => entry.id)).size).toBe(
      SIGN_ENTRIES.length,
    );
  });

  it("gives every phrase a Bangla label, an English gloss, and a pictogram", () => {
    for (const entry of SIGN_ENTRIES) {
      expect(entry.bn.trim().length).toBeGreaterThan(0);
      expect(entry.en.trim().length).toBeGreaterThan(0);
      expect(entry.pictogram.trim().length).toBeGreaterThan(0);
      expect(
        SIGN_CATEGORIES.some((category) => category.id === entry.category),
      ).toBe(true);
    }
  });

  it("does not invent reviewed BdSL media", () => {
    for (const entry of SIGN_ENTRIES) {
      expect(entry.bdslVideoUrl).toBeNull();
    }
  });

  it("filters by category and by Bangla or English text", () => {
    const all: SignEntry[] = SIGN_ENTRIES;
    expect(filterSigns(all, "", "health").every((entry) => entry.category === "health")).toBe(
      true,
    );
    expect(filterSigns(all, "পানি", "all").map((entry) => entry.id)).toEqual(["water"]);
    expect(filterSigns(all, "doctor", "all").map((entry) => entry.id)).toEqual(["doctor"]);
    expect(filterSigns(all, "no-match", "all")).toEqual([]);
  });
});
