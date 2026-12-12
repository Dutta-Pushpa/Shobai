"use client";

import { CaptionBoard } from "@/components/captions/caption-board";
import { usePreferences } from "@/components/preferences-provider";

export function CaptionsPageContent() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="captions-title">
      <p className="eyebrow">{t("Deaf and hard-of-hearing support")}</p>
      <h1 id="captions-title">{t("Near-live captions")}</h1>
      <p className="lede">
        {t(
          "Show spoken Bangla or English as large on-screen text while someone talks. Live recognition depends on this browser; recording and transcription is the fallback.",
        )}
      </p>
      <CaptionBoard />
    </section>
  );
}
