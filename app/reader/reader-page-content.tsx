"use client";

import { ReaderClient } from "./reader-client";
import { usePreferences } from "@/components/preferences-provider";

export function ReaderPageContent() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="reader-title">
      <p className="eyebrow">{t("Reader")}</p>
      <h1 id="reader-title">{t("Adaptive reader")}</h1>
      <p className="lede">
        {t(
          "Paste text, upload a PDF or photo, or upload an audio file. Shobai keeps the original source and its page and section references visible, and tells you what it could not read. Reading and Cards can use opt-in AI adaptation when it is configured. It does not handle video, synchronized captions, or sign language.",
        )}
      </p>
      <ReaderClient />
    </section>
  );
}
