"use client";

import { SignBoard } from "@/components/signs/sign-board";
import { usePreferences } from "@/components/preferences-provider";

export function SignsPageContent() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="signs-title">
      <p className="eyebrow">{t("Visual phrase lookup")}</p>
      <h1 id="signs-title">{t("Sign and pictogram lookup")}</h1>
      <p className="lede">
        {t(
          "Find a large pictogram and phrase for a common need, then show it or read it aloud. This is a lookup, not a sign-language translator.",
        )}
      </p>
      <SignBoard />
    </section>
  );
}
