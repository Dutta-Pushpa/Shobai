import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildYoutubeEmbedUrl,
  filterSigns,
  hasVerifiedBdslMedia,
  isVerifiedYoutubeEmbed,
  SIGN_CATEGORIES,
  SIGN_ENTRIES,
  type SignEntry,
} from "@/lib/signs/data";

describe("sign and pictogram data", () => {
  it("has a curated set of 18 unique phrases", () => {
    expect(SIGN_ENTRIES.length).toBe(18);
    expect(new Set(SIGN_ENTRIES.map((entry) => entry.id)).size).toBe(
      SIGN_ENTRIES.length,
    );
  });

  it("gives every phrase a Bangla label, English gloss, pictogram, and Ishaara.ai link", () => {
    for (const entry of SIGN_ENTRIES) {
      expect(entry.bn.trim().length).toBeGreaterThan(0);
      expect(entry.en.trim().length).toBeGreaterThan(0);
      expect(entry.pictogram.trim().length).toBeGreaterThan(0);
      expect(entry.ishaaraReferenceUrl).toMatch(/^https:\/\/ishaara\.ai\//);
      expect(
        SIGN_CATEGORIES.some((category) => category.id === entry.category),
      ).toBe(true);
    }
  });

  it("populates all 18 entries with placeholder YouTube embeds and keeps local video unset", () => {
    for (const entry of SIGN_ENTRIES) {
      expect(entry.bdslVideoUrl).toBeNull();
      expect(hasVerifiedBdslMedia(entry)).toBe(false);
      expect(isVerifiedYoutubeEmbed(entry)).toBe(true);
      expect(entry.bdslReviewer).toContain("Placeholder");
    }
  });

  it("requires all four gating fields to be non-empty before verifying BdSL media", () => {
    const base: SignEntry = {
      ...SIGN_ENTRIES[0],
      bdslVideoUrl: "/bdsl/help.mp4",
      bdslLicense: "CC BY 4.0",
      bdslReviewer: "Deaf BdSL Reviewer",
      bdslTranscript: "Two-handed help sign",
    };
    expect(hasVerifiedBdslMedia(base)).toBe(true);
    expect(hasVerifiedBdslMedia({ ...base, bdslVideoUrl: null })).toBe(false);
    expect(hasVerifiedBdslMedia({ ...base, bdslVideoUrl: "   " })).toBe(false);
    expect(hasVerifiedBdslMedia({ ...base, bdslLicense: null })).toBe(false);
    expect(hasVerifiedBdslMedia({ ...base, bdslReviewer: "" })).toBe(false);
    expect(hasVerifiedBdslMedia({ ...base, bdslTranscript: "  " })).toBe(false);
  });

  it("verifies any referenced local /bdsl/ video and VTT caption files exist on disk", () => {
    for (const entry of SIGN_ENTRIES) {
      if (entry.bdslVideoUrl?.startsWith("/bdsl/")) {
        const videoPath = path.join(process.cwd(), "public", entry.bdslVideoUrl.slice(1));
        expect(existsSync(videoPath)).toBe(true);
      }
      if (entry.bdslCaptionsVttUrl?.startsWith("/bdsl/")) {
        const vttPath = path.join(process.cwd(), "public", entry.bdslCaptionsVttUrl.slice(1));
        expect(existsSync(vttPath)).toBe(true);
      }
    }
  });

  it("validates YouTube embed metadata and builds nocookie URLs without autoplay", () => {
    const valid: SignEntry = {
      ...SIGN_ENTRIES[0],
      youtubeVideoId: "k6bnLa4YluI",
      youtubeStartSec: 12,
      youtubeEndSec: 18,
      youtubeChannelName: "BRAC",
      bdslReviewer: "Fluent BdSL Reviewer",
      bdslTranscript: "Two-handed help sign",
    };

    expect(isVerifiedYoutubeEmbed(valid)).toBe(true);
    if (isVerifiedYoutubeEmbed(valid)) {
      const url = buildYoutubeEmbedUrl(valid);
      expect(url).toBe("https://www.youtube-nocookie.com/embed/k6bnLa4YluI?start=12&end=18&rel=0");
      expect(url).not.toContain("autoplay=1");
    }

    expect(isVerifiedYoutubeEmbed({ ...valid, youtubeVideoId: "short" })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, youtubeVideoId: "bad/id?12345" })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, youtubeStartSec: -1 })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, youtubeStartSec: 18, youtubeEndSec: 18 })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, youtubeStartSec: 20, youtubeEndSec: 18 })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, youtubeStartSec: 1.5 })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, bdslReviewer: "   " })).toBe(false);
    expect(isVerifiedYoutubeEmbed({ ...valid, bdslTranscript: null })).toBe(false);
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
