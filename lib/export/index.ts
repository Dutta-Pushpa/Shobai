import type { ProcessedDocument } from "@/types/content";
import type { TranscriptChunk } from "@/types/speech";

/**
 * Browser-side export helpers. Everything here is pure string building so the
 * downloads are generated on the user's device and never touch the server.
 */

export function documentToMarkdown(document: ProcessedDocument): string {
  const lines: string[] = [`# ${document.title?.trim() || "Shobai document"}`, ""];
  lines.push(
    `Source: ${document.source.filename ?? document.source.kind} · Extraction: ${document.report.extractionStatus}`,
    "",
  );

  if (document.report.warnings.length > 0) {
    lines.push("## Processing warnings", "");
    for (const warning of document.report.warnings) lines.push(`- ${warning}`);
    lines.push("");
  }

  for (const section of document.sections) {
    lines.push(`## ${section.heading?.trim() || section.id}`, "");
    lines.push(`_References: ${section.sourceRefs.join(", ") || "none"}_`, "");
    lines.push("### Original source", "", section.originalText.trim(), "");
    if (section.simpleText) {
      lines.push("### AI-generated simplified text (check against the source)", "");
      lines.push(section.simpleText.trim(), "");
    }
    if (section.keyPoints.length > 0) {
      lines.push("### AI-generated key points", "");
      for (const point of section.keyPoints) lines.push(`- ${point}`);
      lines.push("");
    }
    if (section.definitions.length > 0) {
      lines.push("### AI-generated definitions", "");
      for (const item of section.definitions) {
        lines.push(`- **${item.term}**: ${item.explanation}`);
      }
      lines.push("");
    }
    if (section.uncertainties.length > 0) {
      lines.push("### Uncertainty notes", "");
      for (const note of section.uncertainties) lines.push(`- ${note}`);
      lines.push("");
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

export function documentToPlainText(document: ProcessedDocument): string {
  return `${document.sections
    .map((section) =>
      [section.heading?.trim(), section.originalText.trim()]
        .filter(Boolean)
        .join("\n\n"),
    )
    .join("\n\n")
    .trim()}\n`;
}

function pad(value: number, width = 2): string {
  return String(Math.floor(value)).padStart(width, "0");
}

export function formatTimestamp(seconds: number, separator: "," | "."): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const totalMs = Math.round(safe * 1000);
  const totalSeconds = Math.floor(totalMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const millis = totalMs % 1000;
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}${separator}${pad(millis, 3)}`;
}

function cueEnd(chunk: TranscriptChunk, next?: TranscriptChunk): number {
  const [start, end] = chunk.timestamp;
  const candidate = end ?? next?.timestamp[0] ?? start + 2;
  return Math.max(start, candidate);
}

function sanitizeCueText(text: string): string {
  return text
    .trim()
    .replace(/\r\n?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .replace(/-->/g, "→");
}

export function transcriptToSrt(chunks: TranscriptChunk[]): string {
  return chunks
    .filter((chunk) => chunk.text.trim())
    .map((chunk, index, list) => {
      const start = formatTimestamp(chunk.timestamp[0], ",");
      const end = formatTimestamp(cueEnd(chunk, list[index + 1]), ",");
      return `${index + 1}\n${start} --> ${end}\n${sanitizeCueText(chunk.text)}\n`;
    })
    .join("\n");
}

export function transcriptToVtt(chunks: TranscriptChunk[]): string {
  const cues = chunks
    .filter((chunk) => chunk.text.trim())
    .map((chunk, index, list) => {
      const start = formatTimestamp(chunk.timestamp[0], ".");
      const end = formatTimestamp(cueEnd(chunk, list[index + 1]), ".");
      return `${start} --> ${end}\n${sanitizeCueText(chunk.text)}\n`;
    });
  return `WEBVTT\n\n${cues.join("\n")}`;
}

export function safeFilename(base: string | undefined, extension: string): string {
  const cleaned = (base ?? "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${cleaned || "shobai"}.${extension}`;
}

/** Triggers a download of locally generated text. Browser only. */
export function downloadText(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = filename;
  window.document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
