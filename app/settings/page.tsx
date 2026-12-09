"use client";

import { SettingsForm } from "@/components/settings/settings-form";
import { usePreferences } from "@/components/preferences-provider";

export default function SettingsPage() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="preferences-title">
      <p className="eyebrow">{t("Preferences")}</p>
      <h1 id="preferences-title">{t("Choose what works for you")}</h1>
      <p className="lede">
        {t(
          "Preferences are optional, combinable, and editable. They describe how you want information presented, not who you are.",
        )}
      </p>
      <SettingsForm />
    </section>
  );
}
