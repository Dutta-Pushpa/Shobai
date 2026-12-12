import { describe, expect, it } from "vitest";
import {
  addLedgerEntry,
  createLedgerEntry,
  parseLedger,
  removeLedgerEntry,
  serializeLedger,
  summarizeLedger,
} from "@/lib/voice/ledger";

const now = new Date("2026-12-11T09:00:00.000Z");

function entry(intent: "sale" | "purchase", amount: number, id: string) {
  return createLedgerEntry({
    intent,
    item: "চাল",
    quantity: 2,
    unit: "kg",
    amount,
    now,
    id,
  });
}

describe("ledger storage", () => {
  it("round-trips valid entries", () => {
    const entries = [entry("sale", 120, "a"), entry("purchase", 90, "b")];
    expect(parseLedger(serializeLedger(entries))).toEqual(entries);
  });

  it("returns an empty ledger for malformed or foreign data", () => {
    expect(parseLedger("not json")).toEqual([]);
    expect(parseLedger(JSON.stringify({ version: 2, entries: [] }))).toEqual([]);
    expect(parseLedger(null)).toEqual([]);
  });

  it("adds newest first and removes by id", () => {
    const first = entry("sale", 50, "a");
    const second = entry("sale", 70, "b");
    const added = addLedgerEntry(addLedgerEntry([], first), second);
    expect(added.map((item) => item.id)).toEqual(["b", "a"]);
    expect(removeLedgerEntry(added, "a").map((item) => item.id)).toEqual(["b"]);
  });

  it("summarizes sales, purchases, and net", () => {
    const summary = summarizeLedger([
      entry("sale", 120, "a"),
      entry("sale", 80, "b"),
      entry("purchase", 50, "c"),
    ]);
    expect(summary.salesTotal).toBe(200);
    expect(summary.purchaseTotal).toBe(50);
    expect(summary.net).toBe(150);
    expect(summary.salesCount).toBe(2);
    expect(summary.purchaseCount).toBe(1);
  });

  it("ignores a missing amount in totals", () => {
    const missing = createLedgerEntry({
      intent: "sale",
      item: "সেবা",
      quantity: null,
      unit: null,
      amount: null,
      now,
      id: "c",
    });
    const summary = summarizeLedger([missing]);
    expect(summary.salesTotal).toBe(0);
    expect(summary.salesCount).toBe(1);
  });
});
