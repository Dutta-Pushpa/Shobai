import { describe, expect, it } from "vitest";
import {
  documentToMarkdown,
  documentToPlainText,
  formatTimestamp,
  safeFilename,
  transcriptToSrt,
  transcriptToVtt,
} from "@/lib/export";
import type { ProcessedDocument } from "@/types/content";

const doc: ProcessedDocument = {
  id: "d1",
  language: "en",
  title: "Clinic note",
  source: { kind: "text" },
  sections: [
    {
      id: "s1",
      heading: "Dose",
      originalText: "Take 1 tablet.",
      simpleText: "One tablet.",
      keyPoints: ["Take one"],
      definitions: [],
      imageDescriptions: [],
      sourceRefs: ["text:1"],
      uncertainties: [],
    },
  ],
  report: { extractionStatus: "complete", generatedOutputs: [], warnings: [] },
};

describe("document export", () => {
  it("keeps source and labels AI output separately in Markdown", () => {
    const md = documentToMarkdown(doc);
    expect(md).toContain("# Clinic note");
    expect(md).toContain("### Original source\n\nTake 1 tablet.");
    expect(md).toContain("AI-generated simplified text");
    expect(md).toContain("_References: text:1_");
  });

  it("exports only source text as plain text", () => {
    expect(documentToPlainText(doc)).toBe("Dose\n\nTake 1 tablet.\n");
  });

  it("builds safe filenames, keeping Bangla letters", () => {
    expect(safeFilename("স্বাস্থ্য / note?", "md")).toBe("স্বাস্থ্য-note.md");
    expect(safeFilename("", "txt")).toBe("shobai.txt");
  });
});

describe("transcript export", () => {
  const chunks = [
    { timestamp: [0, 2.5] as [number, number | null], text: " Hello " },
    { timestamp: [2.5, null] as [number, number | null], text: "world" },
  ];

  it("formats timestamps", () => {
    expect(formatTimestamp(3661.25, ",")).toBe("01:01:01,250");
  });

  it("writes SRT cues and fills an open end", () => {
    expect(transcriptToSrt(chunks)).toBe(
      "1\n00:00:00,000 --> 00:00:02,500\nHello\n\n2\n00:00:02,500 --> 00:00:04,500\nworld\n",
    );
  });

  it("writes a VTT header", () => {
    expect(transcriptToVtt(chunks).startsWith("WEBVTT\n\n00:00:00.000 --> 00:00:02.500")).toBe(true);
  });
});
