"use client";

import { usePreferences } from "@/components/preferences-provider";
import { VoiceLedger } from "@/components/voice/voice-ledger";

export function VoicePageContent() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="voice-title">
      <p className="eyebrow">{t("Voice-first business notebook")}</p>
      <h1 id="voice-title">{t("Voice ledger")}</h1>
      <p className="lede">
        {t(
          "Say a sale or purchase in everyday Bangla or English, check the parsed fields, and save it to a ledger that never leaves this browser. No typing-heavy menu is required.",
        )}
      </p>
      <VoiceLedger />
    </section>
  );
}
