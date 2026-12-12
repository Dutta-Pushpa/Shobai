"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { preferencesSchema } from "@/lib/validation/input";
import {
  UI_MESSAGES,
  translateUi,
  type UiLanguage,
  type UiMessages,
} from "@/lib/i18n/messages";
import {
  defaultAccessPreferences,
  type AccessPreferences,
} from "@/types/preferences";

const STORAGE_KEY = "shobai.preferences.v1";
const UI_LANGUAGE_STORAGE_KEY = "shobai.ui-language.v1";

type PreferencesContextValue = {
  preferences: AccessPreferences;
  uiLanguage: UiLanguage;
  messages: UiMessages;
  t: (text: string, values?: Record<string, string | number>) => string;
  hydrated: boolean;
  setPreference: <Key extends keyof AccessPreferences>(
    key: Key,
    value: AccessPreferences[Key],
  ) => void;
  setUiLanguage: (language: UiLanguage) => void;
  resetPreferences: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function applyPreferences(
  preferences: AccessPreferences,
  uiLanguage: UiLanguage,
): void {
  const root = document.documentElement;
  root.dataset.textSize = preferences.largerText ? "large" : "default";
  root.dataset.spacing = preferences.increasedSpacing ? "increased" : "default";
  root.dataset.contrast = preferences.highContrast ? "high" : "default";
  root.dataset.clutter = preferences.reducedClutter ? "reduced" : "default";
  root.dataset.keyboardFirst = preferences.keyboardFirst ? "true" : "false";
  root.dataset.theme = preferences.theme;
  root.dataset.motion = preferences.reducedMotion ? "reduced" : "default";
  root.lang = uiLanguage;
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<AccessPreferences>(
    defaultAccessPreferences,
  );
  const [uiLanguage, setUiLanguageState] = useState<UiLanguage>("en");
  const [hydrated, setHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect --
     Reading localStorage once on mount is an external-system sync, not a
     render-driven state update. */
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = preferencesSchema.safeParse(JSON.parse(stored));
        if (parsed.success) setPreferences(parsed.data);
      }
      const storedUiLanguage = window.localStorage.getItem(
        UI_LANGUAGE_STORAGE_KEY,
      );
      if (storedUiLanguage === "bn" || storedUiLanguage === "en") {
        setUiLanguageState(storedUiLanguage);
      }
    } catch {
      // Corrupt or unavailable storage falls back to defaults.
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    // Wait for the stored preferences to load so the pre-paint theme script is
    // not overwritten with defaults for one frame.
    if (!hydrated) return;
    applyPreferences(preferences, uiLanguage);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
      window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, uiLanguage);
    } catch {
      // Storage may be disabled; preferences still apply for this session.
    }
  }, [preferences, uiLanguage, hydrated]);

  const setPreference = useCallback(
    <Key extends keyof AccessPreferences>(
      key: Key,
      value: AccessPreferences[Key],
    ) => {
      setPreferences((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const setUiLanguage = useCallback((language: UiLanguage) => {
    setUiLanguageState(language);
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(defaultAccessPreferences);
    setUiLanguageState("en");
  }, []);

  const t = useCallback(
    (text: string, values?: Record<string, string | number>) => {
      const translated = translateUi(uiLanguage, text);
      if (!values) return translated;
      return translated.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
        key in values ? String(values[key]) : placeholder,
      );
    },
    [uiLanguage],
  );

  const value = useMemo(
    () => ({
      preferences,
      uiLanguage,
      messages: UI_MESSAGES[uiLanguage],
      t,
      hydrated,
      setPreference,
      setUiLanguage,
      resetPreferences,
    }),
    [
      preferences,
      uiLanguage,
      t,
      hydrated,
      setPreference,
      setUiLanguage,
      resetPreferences,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return context;
}
