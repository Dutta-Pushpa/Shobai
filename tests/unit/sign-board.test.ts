import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "@/components/preferences-provider";
import { SignBoard } from "@/components/signs/sign-board";
import { SIGN_ENTRIES, type SignEntry } from "@/lib/signs/data";

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderBoard(entries: SignEntry[]): string {
  return renderToStaticMarkup(
    React.createElement(
      PreferencesProvider,
      null,
      React.createElement(SignBoard, { entries }),
    ),
  );
}

describe("SignBoard strict BdSL media gating", () => {
  it("never renders <video> or <iframe> when gating fields are missing", () => {
    const unverifiedBase: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: null,
      bdslPosterUrl: null,
      bdslCaptionsVttUrl: null,
      bdslLicense: null,
      bdslReviewer: null,
      bdslTranscript: null,
      isAiGenerated: false,
      youtubeVideoId: undefined,
      youtubeStartSec: undefined,
      youtubeEndSec: undefined,
      youtubeChannelName: undefined,
    };
    const partialEntries: SignEntry[] = [
      unverifiedBase,
      {
        ...unverifiedBase,
        id: "missing-license",
        bdslVideoUrl: "/bdsl/help.mp4",
        bdslReviewer: "Reviewer",
        bdslTranscript: "Sign gloss",
      },
      {
        ...unverifiedBase,
        id: "missing-reviewer",
        bdslVideoUrl: "/bdsl/help.mp4",
        bdslLicense: "CC BY 4.0",
        bdslTranscript: "Sign gloss",
      },
      {
        ...unverifiedBase,
        id: "missing-transcript",
        bdslVideoUrl: "/bdsl/help.mp4",
        bdslLicense: "CC BY 4.0",
        bdslReviewer: "Reviewer",
      },
    ];

    const html = renderBoard(partialEntries);
    expect(html).not.toContain("<video");
    expect(html).toContain("BdSL clip pending review; showing pictogram.");
  });

  it("renders accessible <video> without autoplay and omits AI warning when isAiGenerated is false", () => {
    const verifiedEntry: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: "/bdsl/help.mp4",
      bdslPosterUrl: "/bdsl/help.jpg",
      bdslCaptionsVttUrl: "/bdsl/help.vtt",
      bdslLicense: "CC BY 4.0",
      bdslReviewer: "Fluent BdSL Reviewer",
      bdslTranscript: "Both hands raised in help sign",
      isAiGenerated: false,
    };

    const html = renderBoard([verifiedEntry]);
    expect(html).toContain("<video");
    expect(html).toContain("controls");
    expect(html).toContain('preload="metadata"');
    expect(html).toContain("playsInline");
    expect(html.toLowerCase()).not.toContain("autoplay");
    expect(html).toContain('poster="/bdsl/help.jpg"');
    expect(html).toContain('kind="captions"');
    expect(html).toContain('src="/bdsl/help.vtt"');
    expect(html).toContain("Both hands raised in help sign");
    expect(html).toContain("Fluent BdSL Reviewer");
    expect(html).toContain("CC BY 4.0");
    expect(html).not.toContain("AI-Generated Demo · AI can make mistakes");
  });

  it("renders the AI-mistake warning banner whenever isAiGenerated is true", () => {
    const aiEntry: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: "/bdsl/help.mp4",
      bdslCaptionsVttUrl: "/bdsl/help.vtt",
      bdslLicense: "AI-Generated Demo (Unverified)",
      bdslReviewer: "Unreviewed — AI Output (May Contain Mistakes)",
      bdslTranscript: "AI preview",
      isAiGenerated: true,
    };
    const html = renderBoard([aiEntry]);
    expect(html).toContain("<video");
    expect(html).toContain("AI-Generated Demo · AI can make mistakes — verify sign on Ishaara.ai");
  });

  it("renders external Ishaara.ai links with target=_blank and rel=noopener noreferrer", () => {
    const html = renderBoard([SIGN_ENTRIES[0]]);
    expect(html).toContain('href="https://ishaara.ai/"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("prefers local <video> over YouTube embed when both are verified", () => {
    const both: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: "/bdsl/help.mp4",
      bdslLicense: "CC BY 4.0",
      isAiGenerated: false,
      youtubeVideoId: "k6bnLa4YluI",
      youtubeStartSec: 12,
      youtubeEndSec: 18,
      youtubeChannelName: "BRAC",
    };
    const html = renderBoard([both]);
    expect(html).toContain("<video");
    expect(html).not.toContain("<iframe");
  });

  it("renders privacy-enhanced youtube-nocookie iframe when online and no local video exists", () => {
    vi.stubGlobal("navigator", { onLine: true });
    const ytOnly: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: null,
      bdslLicense: null,
      bdslReviewer: "Fluent BdSL Reviewer",
      bdslTranscript: "Help sign segment",
      youtubeVideoId: "k6bnLa4YluI",
      youtubeStartSec: 12,
      youtubeEndSec: 18,
      youtubeChannelName: "BRAC",
    };
    const html = renderBoard([ytOnly]);
    expect(html).toContain("<iframe");
    expect(html).toContain('src="https://www.youtube-nocookie.com/embed/k6bnLa4YluI?start=12&amp;end=18&amp;rel=0"');
    expect(html).toContain('title="Bangla Sign Language video for');
    expect(html).toContain("Source: YouTube (BRAC) · Online stream");
    expect(html).not.toContain("autoplay=1");
  });

  it("falls back to pictogram when offline even if verified YouTube embed exists", () => {
    vi.stubGlobal("navigator", { onLine: false });
    const ytOnly: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: null,
      bdslLicense: null,
      bdslReviewer: "Fluent BdSL Reviewer",
      bdslTranscript: "Help sign segment",
      youtubeVideoId: "k6bnLa4YluI",
      youtubeStartSec: 12,
      youtubeEndSec: 18,
      youtubeChannelName: "BRAC",
    };
    const html = renderBoard([ytOnly]);
    expect(html).not.toContain("<iframe");
    expect(html).toContain("Offline — showing pictogram.");
  });
});
