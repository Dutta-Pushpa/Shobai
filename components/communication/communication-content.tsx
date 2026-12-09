"use client";

import { CommunicationBoard } from "@/components/communication/communication-board";
import { usePreferences } from "@/components/preferences-provider";

export function CommunicationContent() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="communication-title">
      <p className="eyebrow">{t("Optional communication support")}</p>
      <h1 id="communication-title">{t("Communication cards")}</h1>
      <p className="lede">
        {t(
          "Show or read a short phrase when speaking is difficult. Cards are user-controlled, stored locally, and clearly separate from extracted source content and AI adaptation.",
        )}
      </p>
      <CommunicationBoard />
    </section>
  );
}
