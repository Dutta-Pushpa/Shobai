"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/components/preferences-provider";
import { Icon } from "@/components/ui/icons";

const GUIDE_KEY = "shobai.reader-guide.v1";

/**
 * Three-step orientation shown on the reader until the person dismisses it.
 * Stored only in this browser. It is a plain region, not a modal, so it never
 * blocks the form.
 */
export function FirstRunGuide() {
  const { t } = usePreferences();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(GUIDE_KEY) === "dismissed";
    } catch {
      dismissed = false;
    }
    // localStorage is only readable after mount; this avoids a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(!dismissed);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(GUIDE_KEY, "dismissed");
    } catch {
      // Storage blocked: hide for this visit only.
    }
    setVisible(false);
  };

  return (
    <aside className="first-run-guide notice" aria-labelledby="first-run-title">
      <h3 id="first-run-title">
        <Icon name="info" size={18} /> {t("How the reader works")}
      </h3>
      <ol>
        <li>{t("Choose what you have: text, a PDF or photo, or audio.")}</li>
        <li>{t("Add it and press the button. Nothing is stored.")}</li>
        <li>{t("Switch between Source, Reading, Cards, and Audio-first views.")}</li>
      </ol>
      <button type="button" className="button button-secondary button-small" onClick={dismiss}>
        {t("Got it")}
      </button>
    </aside>
  );
}
