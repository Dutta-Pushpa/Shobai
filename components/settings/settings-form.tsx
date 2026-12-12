"use client";

import Link from "next/link";
import { usePreferences } from "@/components/preferences-provider";
import { Disclosure } from "@/components/ui/disclosure";
import { Toast, useToast } from "@/components/ui/toast";
import { translateUi } from "@/lib/i18n/messages";
import type { AccessPreferences } from "@/types/preferences";

const modes = [
  {
    value: "simplified-reading",
    label: "Simplified Reading",
    description:
      "Reading view with generated simplification when an AI provider is configured and enabled.",
  },
  {
    value: "audio-first",
    label: "Audio-first",
    description:
      "Transcript with a configured server voice, or browser speech when no server voice is available.",
  },
  {
    value: "visual-cards",
    label: "Visual Learning Cards",
    description:
      "Learning cards with generated key points and definitions when AI is enabled.",
  },
] as const;

const presentationOptions: Array<{
  key: keyof AccessPreferences;
  label: string;
  description: string;
}> = [
  {
    key: "largerText",
    label: "Larger text",
    description: "Increases the base text size across the app.",
  },
  {
    key: "increasedSpacing",
    label: "Increased spacing",
    description: "Adds line, word, and letter spacing for easier reading.",
  },
  {
    key: "highContrast",
    label: "High contrast",
    description: "Uses black text, white surfaces, and stronger borders.",
  },
  {
    key: "reducedClutter",
    label: "Reduced clutter",
    description: "Hides decorative panels while keeping required information.",
  },
  {
    key: "keyboardFirst",
    label: "Keyboard-first hints",
    description: "Shows keyboard tips on the reader and strengthens focus rings.",
  },
  {
    key: "reducedMotion",
    label: "Reduce motion",
    description: "Turns off animations and transitions. Your device's reduce-motion setting is always respected.",
  },
];

const themeOptions = [
  {
    value: "system",
    label: "System",
    description: "Follow this device's light or dark appearance.",
  },
  {
    value: "light",
    label: "Light",
    description: "Light surfaces with dark text.",
  },
  {
    value: "dark",
    label: "Dark",
    description: "Dark surfaces with light text, useful in low light.",
  },
] as const;

const readingLevelOptions = [
  {
    value: "simple",
    label: "Simple",
    description: "Short sentences and everyday words.",
  },
  {
    value: "very-simple",
    label: "Very simple",
    description: "One idea per sentence, about 8 to 10 words each.",
  },
] as const;

export function SettingsForm() {
  const {
    preferences,
    uiLanguage,
    hydrated,
    setPreference,
    setUiLanguage,
    resetPreferences,
    t,
  } = usePreferences();
  // Visible "saved" chip that is also announced politely to screen readers.
  const { message: announcement, show: setAnnouncement } = useToast();

  const update = <Key extends keyof AccessPreferences>(
    key: Key,
    value: AccessPreferences[Key],
  ) => {
    setPreference(key, value);
    setAnnouncement(t("Saved on this device."));
  };

  return (
    <div className="settings-layout">
      <p className="notice" role="note">
        {t(
          "Preferences are optional, combinable, and stored only in this browser. They are not a disability profile, and you can reset them at any time.",
        )}
      </p>

      <form
        className="settings-form"
        onSubmit={(event) => event.preventDefault()}
        aria-describedby="settings-storage-note"
      >
        <fieldset className="form-group">
          <legend>{t("Content language")}</legend>
          <p className="field-hint" id="language-hint">
            {t(
              "Used for extraction warnings and generated text when AI adaptation is enabled.",
            )}
          </p>
          <div className="choice-row" aria-describedby="language-hint">
            {(
              [
                { value: "bn", label: "বাংলা (Bangla)" },
                { value: "en", label: "English" },
              ] as const
            ).map((option) => (
              <label className="choice" key={option.value}>
                <input
                  type="radio"
                  name="language"
                  value={option.value}
                  checked={preferences.language === option.value}
                  onChange={() => update("language", option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-group">
          <legend>{t("Interface language")}</legend>
          <p className="field-hint" id="ui-language-hint">
            {t("Changes navigation and landing page labels in this browser.")}
          </p>
          <div className="choice-row" aria-describedby="ui-language-hint">
            <label className="choice">
              <input
                type="radio"
                name="uiLanguage"
                value="en"
                checked={uiLanguage === "en"}
                onChange={() => {
                  setUiLanguage("en");
                  setAnnouncement(
                    translateUi("en", "Interface language set to English."),
                  );
                }}
              />
              <span>EN (UI)</span>
            </label>
            <label className="choice">
              <input
                type="radio"
                name="uiLanguage"
                value="bn"
                checked={uiLanguage === "bn"}
                onChange={() => {
                  setUiLanguage("bn");
                  setAnnouncement(
                    translateUi("bn", "Interface language set to Bangla."),
                  );
                }}
              />
              <span>বাংলা (UI)</span>
            </label>
          </div>
        </fieldset>

        <fieldset className="form-group" aria-describedby="theme-hint">
          <legend>{t("Appearance")}</legend>
          <p className="field-hint" id="theme-hint">
            {t(
              "Choose how Shobai looks. System follows this device's light or dark setting. High contrast takes precedence over the color theme.",
            )}
          </p>
          <div className="stack">
            {themeOptions.map((option) => (
              <label className="choice choice-block" key={option.value}>
                <input
                  type="radio"
                  name="theme"
                  value={option.value}
                  checked={preferences.theme === option.value}
                  onChange={() => update("theme", option.value)}
                />
                <span>
                  <strong>{t(option.label)}</strong>
                  <span className="choice-description">
                    {t(option.description)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-group" aria-describedby="reading-level-hint">
          <legend>{t("AI reading level")}</legend>
          <p className="field-hint" id="reading-level-hint">
            {t(
              "Used only when you turn on AI adaptation in the reader. The original source is always shown as well.",
            )}
          </p>
          <div className="stack">
            {readingLevelOptions.map((option) => (
              <label className="choice choice-block" key={option.value}>
                <input
                  type="radio"
                  name="readingLevel"
                  value={option.value}
                  checked={preferences.readingLevel === option.value}
                  onChange={() => update("readingLevel", option.value)}
                />
                <span>
                  <strong>{t(option.label)}</strong>
                  <span className="choice-description">
                    {t(option.description)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-group">
          <legend>{t("Presentation")}</legend>
          <p className="field-hint">
            {t("These options apply immediately and are saved on this device.")}
          </p>
          <div className="stack">
            {presentationOptions.map((option) => (
              <label className="choice choice-block" key={option.key}>
                <input
                  type="checkbox"
                  checked={Boolean(preferences[option.key])}
                  onChange={(event) =>
                    update(option.key, event.target.checked)
                  }
                />
                <span>
                  <strong>{t(option.label)}</strong>
                  <span className="choice-description">
                    {t(option.description)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-group">
          <legend>{t("Default reading mode")}</legend>
          <p className="field-hint">
            {t(
              "Saved as a default for the reader. AI-generated content appears only when a server provider is configured and you enable AI adaptation on the reader.",
            )}
          </p>
          <div className="stack">
            {modes.map((mode) => (
              <label className="choice choice-block" key={mode.value}>
                <input
                  type="radio"
                  name="defaultMode"
                  value={mode.value}
                  checked={preferences.defaultMode === mode.value}
                  onChange={() => update("defaultMode", mode.value)}
                />
                <span>
                  <strong>{t(mode.label)}</strong>
                  <span className="choice-description">
                    {t(mode.description)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Disclosure className="later-features" summary={t("Related tools")}>
        <fieldset className="form-group" aria-describedby="related-tools-note">
          <legend>{t("Available on their own pages")}</legend>
          <p className="field-hint" id="related-tools-note">
            {t(
              "AI image description is opt-in in the reader after a PNG/JPEG upload. Near-live captions and the voice ledger have their own pages. These are not preferences and have no toggle here.",
            )}
          </p>
          <div className="form-actions">
            <Link className="button button-secondary" href="/reader">
              {t("Open the reader")}
            </Link>
            <Link className="button button-secondary" href="/captions">
              {t("Open captions")}
            </Link>
          </div>
        </fieldset>
        </Disclosure>

        <div className="form-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              resetPreferences();
              setAnnouncement(t("Preferences reset to defaults."));
            }}
          >
            {t("Reset preferences")}
          </button>
        </div>
      </form>

      <section className="settings-preview" aria-labelledby="settings-preview-title">
        <h2 id="settings-preview-title">{t("Live readability preview")}</h2>
        <p className="field-hint">
          {t(
            "Your typography, spacing, and contrast choices update this sample immediately.",
          )}
        </p>
        <div className="preview-sample">
          <p lang="en">
            Clear reading starts with comfortable spacing, legible fonts, and
            calm visual boundaries.
          </p>
          <p lang="bn">
            সহজপাঠ্য ফন্ট, পর্যাপ্ত ফাঁকা জায়গা এবং স্পষ্ট কনট্রাস্ট পড়া অনেক সহজ করে তোলে।
          </p>
        </div>
      </section>

      <p className="field-hint" id="settings-storage-note">
        {hydrated
          ? t(
              "Preferences are stored in this browser only. Clearing site data removes them.",
            )
          : t("Loading saved preferences…")}
      </p>
      <Toast message={announcement} />
    </div>
  );
}
