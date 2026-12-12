import { describe, expect, it } from "vitest";
import { parseVoiceCommand } from "@/lib/voice/parse";

describe("parseVoiceCommand", () => {
  it("parses a Bangla sale with number words", () => {
    const draft = parseVoiceCommand("দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম");
    expect(draft).not.toBeNull();
    expect(draft?.intent).toBe("sale");
    expect(draft?.item).toBe("চাল");
    expect(draft?.quantity).toBe(2);
    expect(draft?.unit).toBe("kg");
    expect(draft?.amount).toBe(120);
    expect(draft?.confidence).toBe("high");
  });

  it("parses Bangla digits and a purchase", () => {
    const draft = parseVoiceCommand("৫ পিস কলা ১০০ টাকায় কিনেছি");
    expect(draft?.intent).toBe("purchase");
    expect(draft?.item).toBe("কলা");
    expect(draft?.quantity).toBe(5);
    expect(draft?.unit).toBe("piece");
    expect(draft?.amount).toBe(100);
  });

  it("parses a stock check without treating it as a transaction", () => {
    const draft = parseVoiceCommand("স্টকে বিশ কেজি চাল আছে");
    expect(draft?.intent).toBe("stock");
    expect(draft?.item).toBe("চাল");
    expect(draft?.quantity).toBe(20);
    expect(draft?.unit).toBe("kg");
    expect(draft?.amount).toBeNull();
  });

  it("parses English input", () => {
    const draft = parseVoiceCommand("sold 2 kg rice for 120 taka");
    expect(draft?.intent).toBe("sale");
    expect(draft?.item).toBe("rice");
    expect(draft?.quantity).toBe(2);
    expect(draft?.amount).toBe(120);
  });

  it("keeps a bare number as an inferred amount and says so", () => {
    const draft = parseVoiceCommand("চাল বিক্রি ১২০");
    expect(draft?.intent).toBe("sale");
    expect(draft?.amount).toBe(120);
    expect(draft?.notes.join(" ")).toMatch(/currency word/i);
  });

  it("does not invent an intent", () => {
    const draft = parseVoiceCommand("চাল ১০০ টাকা");
    expect(draft?.intent).toBeNull();
    expect(draft?.missing).toContain("intent");
    expect(draft?.confidence).toBe("low");
  });

  it("does not invent an item", () => {
    const draft = parseVoiceCommand("বিক্রি ১০০ টাকা");
    expect(draft?.intent).toBe("sale");
    expect(draft?.item).toBe("");
    expect(draft?.missing).toContain("item");
  });

  it("returns null for empty input", () => {
    expect(parseVoiceCommand("   ")).toBeNull();
  });
});
