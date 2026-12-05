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
  defaultAccessPreferences,
  type AccessPreferences,
} from "@/types/preferences";

const STORAGE_KEY = "shobai.preferences.v1";

type PreferencesContextValue = {
  preferences: AccessPreferences;
  hydrated: boolean;
  setPreference: <Key extends keyof AccessPreferences>(
    key: Key,
    value: AccessPreferences[Key],
  ) => void;
  resetPreferences: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function applyPreferences(preferences: AccessPreferences): void {
  const root = document.documentElement;
  root.dataset.textSize = preferences.largerText ? "large" : "default";
  root.dataset.spacing = preferences.increasedSpacing ? "increased" : "default";
  root.dataset.contrast = preferences.highContrast ? "high" : "default";
  root.dataset.clutter = preferences.reducedClutter ? "reduced" : "default";
  root.dataset.keyboardFirst = preferences.keyboardFirst ? "true" : "false";
  root.lang = preferences.language;
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<AccessPreferences>(
    defaultAccessPreferences,
  );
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
    } catch {
      // Corrupt or unavailable storage falls back to defaults.
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    applyPreferences(preferences);
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Storage may be disabled; preferences still apply for this session.
    }
  }, [preferences, hydrated]);

  const setPreference = useCallback(
    <Key extends keyof AccessPreferences>(
      key: Key,
      value: AccessPreferences[Key],
    ) => {
      setPreferences((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const resetPreferences = useCallback(() => {
    setPreferences(defaultAccessPreferences);
  }, []);

  const value = useMemo(
    () => ({ preferences, hydrated, setPreference, resetPreferences }),
    [preferences, hydrated, setPreference, resetPreferences],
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
