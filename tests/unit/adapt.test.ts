import { describe, expect, it } from "vitest";
import { adaptDocument } from "@/lib/ai/adapt";
import type { AdaptationProvider } from "@/lib/ai/types";
import type { ProcessedDocument } from "@/types/content";

function sampleDocument(): ProcessedDocument {
  return {
    id: "doc-1",
    language: "en",
    title: "Water Cycle",
    source: { kind: "text", byteSize: 120 },
    sections: [
      {
        id: "section-1",
        heading: "Evaporation",
        originalText: "Water evaporates at 100 degrees Celsius under standard pressure.",
        keyPoints: [],
        definitions: [],
        imageDescriptions: [],
        sourceRefs: ["text:1"],
        uncertainties: [],
      },
      {
        id: "section-2",
        heading: "Condensation",
        originalText: "Water vapor cools and forms clouds.",
        keyPoints: [],
        definitions: [],
        imageDescriptions: [],
        sourceRefs: ["text:2"],
        uncertainties: [],
      },
    ],
    report: {
      extractionStatus: "complete",
      generatedOutputs: [],
      warnings: [],
    },
  };
}

function mockProvider(
  impl: () => Promise<unknown>,
): AdaptationProvider {
  return {
    name: "mock-provider",
    model: "mock-model",
    adapt: impl,
  };
}

describe("adaptDocument", () => {
  it("returns disabled status when adaptation is not requested", async () => {
    const result = await adaptDocument(sampleDocument(), {
      requested: false,
      provider: null,
    });
    expect(result.adaptation).toEqual({ status: "disabled", warnings: [] });
  });

  it("returns not_configured status when requested without a provider", async () => {
    const result = await adaptDocument(sampleDocument(), {
      requested: true,
      provider: null,
    });
    expect(result.adaptation?.status).toBe("not_configured");
    expect(result.adaptation?.warnings.length).toBeGreaterThan(0);
  });

  it("merges valid adaptations and marks complete", async () => {
    const provider = mockProvider(async () => ({
      sections: [
        {
          id: "section-1",
          simpleText: "Water turns into vapor at 100 degrees Celsius.",
          keyPoints: ["Evaporation happens at 100 degrees Celsius."],
          definitions: [
            { term: "Evaporation", explanation: "Liquid turning into vapor." },
          ],
        },
        {
          id: "section-2",
          simpleText: "Cool vapor forms clouds.",
        },
      ],
    }));

    const result = await adaptDocument(sampleDocument(), {
      requested: true,
      provider,
    });

    expect(result.adaptation?.status).toBe("complete");
    expect(result.adaptation?.provider).toBe("mock-provider");
    expect(result.adaptation?.model).toBe("mock-model");
    expect(result.sections[0].simpleText).toBe(
      "Water turns into vapor at 100 degrees Celsius.",
    );
    expect(result.sections[0].keyPoints).toEqual([
      "Evaporation happens at 100 degrees Celsius.",
    ]);
    expect(result.sections[0].definitions).toHaveLength(1);
    expect(result.report.generatedOutputs).toEqual(
      expect.arrayContaining([
        "AI simplified text",
        "AI key points",
        "AI definitions",
      ]),
    );
  });

  it("adds an uncertainty note when numbers are omitted from simpleText", async () => {
    const provider = mockProvider(async () => ({
      sections: [
        {
          id: "section-1",
          simpleText: "Water turns into vapor when heated.",
        },
        {
          id: "section-2",
          simpleText: "Cool vapor forms clouds.",
        },
      ],
    }));

    const result = await adaptDocument(sampleDocument(), {
      requested: true,
      provider,
    });

    expect(result.sections[0].uncertainties).toEqual(
      expect.arrayContaining([expect.stringContaining("100")]),
    );
  });

  it("falls back safely when the provider throws", async () => {
    const provider = mockProvider(async () => {
      throw new Error("Network error");
    });

    const doc = sampleDocument();
    const result = await adaptDocument(doc, {
      requested: true,
      provider,
    });

    expect(result.adaptation?.status).toBe("failed");
    expect(result.sections).toEqual(doc.sections);
  });

  it("falls back safely when the provider returns an invalid schema", async () => {
    const provider = mockProvider(async () => ({
      sections: [{ id: "section-1", unexpectedField: true }],
    }));

    const doc = sampleDocument();
    const result = await adaptDocument(doc, {
      requested: true,
      provider,
    });

    expect(result.adaptation?.status).toBe("failed");
    expect(result.sections).toEqual(doc.sections);
  });

  it("marks partial and warns on unknown or duplicate section IDs", async () => {
    const provider = mockProvider(async () => ({
      sections: [
        { id: "section-1", simpleText: "First version at 100." },
        { id: "section-1", simpleText: "Updated version at 100." },
        { id: "unknown-id", simpleText: "Ignored." },
      ],
    }));

    const result = await adaptDocument(sampleDocument(), {
      requested: true,
      provider,
    });

    expect(result.adaptation?.status).toBe("partial");
    expect(result.sections[0].simpleText).toBe("Updated version at 100.");
    expect(result.adaptation?.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps an earlier usable duplicate when the last duplicate has no generated output", async () => {
    const provider = mockProvider(async () => ({
      sections: [
        { id: "section-1", simpleText: "Usable version at 100." },
        { id: "section-1" },
        { id: "section-2", simpleText: "Cool vapor forms clouds." },
      ],
    }));

    const result = await adaptDocument(sampleDocument(), {
      requested: true,
      provider,
    });

    expect(result.adaptation?.status).toBe("partial");
    expect(result.sections[0].simpleText).toBe("Usable version at 100.");
    expect(result.adaptation?.warnings).toEqual(
      expect.arrayContaining([expect.stringContaining("duplicate")]),
    );
  });
});

describe("Bangla preservation checks", () => {
  function banglaDocument(): ProcessedDocument {
    const doc = sampleDocument();
    doc.language = "bn";
    doc.sections = [
      {
        ...doc.sections[0],
        originalText: "প্রতিদিন ২টি ট্যাবলেট ৫ দিন সেবন করুন।",
      },
    ];
    return doc;
  }

  it("treats Bangla and ASCII digits as the same number", async () => {
    const provider = mockProvider(async () => ({
      sections: [{ id: "section-1", simpleText: "প্রতিদিন 2টি ট্যাবলেট 5 দিন খান।" }],
    }));
    const result = await adaptDocument(banglaDocument(), { requested: true, provider });
    expect(result.sections[0].uncertainties.join(" ")).not.toMatch(/omits number/);
  });

  it("flags a dropped Bangla measurement", async () => {
    const provider = mockProvider(async () => ({
      sections: [{ id: "section-1", simpleText: "প্রতিদিন ২টি ট্যাবলেট খান।" }],
    }));
    const result = await adaptDocument(banglaDocument(), { requested: true, provider });
    expect(result.sections[0].uncertainties.join(" ")).toMatch(/measurement/);
  });
});
