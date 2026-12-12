import { z } from "zod";

export const LEDGER_STORAGE_KEY = "shobai.ledger.v1";
export const MAX_LEDGER_ENTRIES = 200;

export type LedgerEntry = {
  id: string;
  createdAt: string;
  intent: "sale" | "purchase";
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number | null;
};

const entrySchema = z.strictObject({
  id: z.string().min(1).max(80),
  createdAt: z.string().min(1).max(40),
  intent: z.enum(["sale", "purchase"]),
  item: z.string().trim().min(1).max(120),
  quantity: z.number().finite().nonnegative().nullable(),
  unit: z.string().trim().max(20).nullable(),
  amount: z.number().finite().nonnegative().nullable(),
});

const stateSchema = z.strictObject({
  version: z.literal(1),
  entries: z.array(z.unknown()).max(MAX_LEDGER_ENTRIES),
});

/** Parses stored JSON defensively; malformed entries are skipped rather than discarding valid ones. */
export function parseLedger(raw: string | null): LedgerEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  const result = stateSchema.safeParse(parsed);
  if (!result.success) return [];
  const valid: LedgerEntry[] = [];
  for (const item of result.data.entries) {
    const entry = entrySchema.safeParse(item);
    if (entry.success) valid.push(entry.data);
  }
  return valid;
}

export function serializeLedger(entries: LedgerEntry[]): string {
  return JSON.stringify({ version: 1, entries: entries.slice(0, MAX_LEDGER_ENTRIES) });
}

export function createLedgerEntry(input: {
  intent: "sale" | "purchase";
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number | null;
  now?: Date;
  id?: string;
}): LedgerEntry {
  const id =
    input.id ??
    (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `ledger-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  return {
    id,
    createdAt: (input.now ?? new Date()).toISOString(),
    intent: input.intent,
    item: input.item.trim().slice(0, 120),
    quantity: input.quantity,
    unit: input.unit,
    amount: input.amount,
  };
}

export function addLedgerEntry(
  entries: LedgerEntry[],
  entry: LedgerEntry,
): LedgerEntry[] {
  return [entry, ...entries].slice(0, MAX_LEDGER_ENTRIES);
}

export function removeLedgerEntry(
  entries: LedgerEntry[],
  id: string,
): LedgerEntry[] {
  return entries.filter((entry) => entry.id !== id);
}

export type LedgerSummary = {
  salesTotal: number;
  purchaseTotal: number;
  net: number;
  salesCount: number;
  purchaseCount: number;
};

export function summarizeLedger(entries: LedgerEntry[]): LedgerSummary {
  let salesTotal = 0;
  let purchaseTotal = 0;
  let salesCount = 0;
  let purchaseCount = 0;

  for (const entry of entries) {
    const amount = entry.amount ?? 0;
    if (entry.intent === "sale") {
      salesTotal += amount;
      salesCount += 1;
    } else {
      purchaseTotal += amount;
      purchaseCount += 1;
    }
  }

  return {
    salesTotal,
    purchaseTotal,
    net: salesTotal - purchaseTotal,
    salesCount,
    purchaseCount,
  };
}
