import { describe, expect, it } from "vitest";
import { adaptDocument } from "@/lib/ai/adapt";
import type { AdaptationProvider } from "@/lib/ai/types";
import type { ProcessedDocument } from "@/types/content";

function documentWithSections(count = 1): ProcessedDocument {
  return {
    id: "doc-test",
    language: "en",
    title: "Example",
    source: { kind: "text" },
    sections: Array.from({ length: count }, (_, index) => ({
      id: `section-${index + 1}`,
      heading: `Section ${index + 1}`,
      originalText:
        "The dose is 42 mg. Do not exceed 42 mg without medical advice.",
      keyPoints: [],
      definitions: [],
      imageDescriptions: [],
      sourceRefs: [`text:${index + 1}`],
      uncertainties: [],
    })),
    report: {
      extractionStatus: "complete",
      generatedOutputs: [],
      warnings: [],
    },
  };
}

function providerReturning(value: unknown): AdaptationProvider {
  return {
    name: "test-provider",
    model: "test-model",
    async adapt() {
      return value;
    },
  };
}

describe("adaptDocument", () => {
  it("merges generated fields without changing source text or references", async () => {
    const original = documentWithSections();
    const adapted = await adaptDocument(original, {
      requested: true,
      provider: providerReturning({
        sections: [
          {
            id: "section-1",
            simpleText: "The dose is 42 mg.",
            keyPoints: ["The dose is 42 mg."],
            definitions: [{ term: "mg", explanation: "milligram" }],
            uncertainties: [],
          },
        ],
      }),
    });

    expect(adapted.adaptation?.status).toBe("complete");
    expect(adapted.adaptation?.provider).toBe("test-provider");
    expect(adapted.sections[0].originalText).toBe(
      original.sections[0].originalText,
    );
    expect(adapted.sections[0].sourceRefs).toEqual(["text:1"]);
    expect(adapted.sections[0].simpleText).toBe("The dose is 42 mg.");
    expect(adapted.sections[0].definitions).toHaveLength(1);
    expect(adapted.report.generatedOutputs).toContain("AI simplified text");
    expect(adapted.report.generatedOutputs).toContain("AI key points");
    expect(adapted.report.generatedOutputs).toContain("AI definitions");
  });

  it("rejects fields that could overwrite the source", async () => {
    const original = documentWithSections();
    const adapted = await adaptDocument(original, {
      requested: true,
      provider: providerReturning({
        sections: [
          {
            id: "section-1",
            originalText: "A model-authored replacement.",
            simpleText: "A replacement.",
          },
        ],
      }),
    });

    expect(adapted.adaptation?.status).toBe("failed");
    expect(adapted.sections[0].originalText).toBe(
      original.sections[0].originalText,
    );
    expect(adapted.sections[0].simpleText).toBeUndefined();
    expect(adapted.report.generatedOutputs).toEqual([]);
  });

  it("marks a partial result when some sections are missing", async () => {
    const original = documentWithSections(2);
    const adapted = await adaptDocument(original, {
      requested: true,
      provider: providerReturning({
        sections: [
          {
            id: "section-1",
            simpleText: "A 42 mg dose.",
          },
        ],
      }),
    });

    expect(adapted.adaptation?.status).toBe("partial");
    expect(adapted.adaptation?.warnings.join(" ")).toContain(
      "1 of 2 sent sections",
    );
    expect(adapted.sections[1].simpleText).toBeUndefined();
  });

  it("adds an uncertainty note when generated text drops a source number", async () => {
    const original = documentWithSections();
    const adapted = await adaptDocument(original, {
      requested: true,
      provider: providerReturning({
        sections: [
          {
            id: "section-1",
            simpleText: "Take the medicine as advised.",
          },
        ],
      }),
    });

    expect(adapted.sections[0].uncertainties.join(" ")).toContain("42");
    expect(adapted.sections[0].originalText).toContain("42 mg");
  });

  it("flags dropped negation and safety wording", async () => {
    const original = documentWithSections();
    const adapted = await adaptDocument(original, {
      requested: true,
      provider: providerReturning({
        sections: [
          {
            id: "section-1",
            simpleText: "The dose is 42 mg and may be taken freely.",
          },
        ],
      }),
    });

    const notes = adapted.sections[0].uncertainties.join(" ").toLowerCase();
    expect(notes).toContain("negation");
    expect(notes).toContain("do not");
    expect(adapted.sections[0].originalText).toContain("Do not exceed");
  });

  it("leaves source-only views when adaptation is disabled or unavailable", async () => {
    const original = documentWithSections();
    const disabled = await adaptDocument(original, {
      requested: false,
      provider: providerReturning({ sections: [] }),
    });
    const unavailable = await adaptDocument(original, {
      requested: true,
      provider: null,
    });

    expect(disabled.adaptation?.status).toBe("disabled");
    expect(disabled.sections).toEqual(original.sections);
    expect(unavailable.adaptation?.status).toBe("not_configured");
    expect(unavailable.sections).toEqual(original.sections);
  });

  it("ignores section identifiers that were not sent to the provider", async () => {
    const original = documentWithSections();
    const adapted = await adaptDocument(original, {
      requested: true,
      provider: providerReturning({
        sections: [
          {
            id: "section-1",
            simpleText: "The dose is 42 mg.",
          },
          {
            id: "section-unknown",
            simpleText: "An invented section.",
          },
        ],
      }),
    });

    expect(adapted.sections).toHaveLength(1);
    expect(adapted.adaptation?.warnings.join(" ")).toContain(
      "not in the source",
    );
  });
});
