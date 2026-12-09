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
          "Provide pasted text, a text-layer PDF, or a PNG/JPEG image. This build accepts text, PDF, and image input only; it does not transcribe audio or video, generate captions, or translate sign language. It extracts the source, keeps page and section references, and reports what it could not read. Reading and Cards can use an opt-in AI adaptation when configured; audio uses a configured server voice or the browser.",
        )}
      </p>
      <ReaderClient />
    </section>
  );
}
