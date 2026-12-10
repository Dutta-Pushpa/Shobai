"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/components/preferences-provider";
import { Icon } from "@/components/ui/icons";

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

/**
 * Compact light/dark shortcut for the site header. It writes an explicit
 * preference; the full System/Light/Dark choice lives in `/settings`.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { preferences, setPreference, t } = usePreferences();
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(DARK_MEDIA_QUERY);
    const update = () => setSystemPrefersDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const effectiveTheme =
    preferences.theme === "dark" ||
    (preferences.theme === "system" && systemPrefersDark)
      ? "dark"
      : "light";
  const label = t(
    effectiveTheme === "dark"
      ? "Switch to light theme"
      : "Switch to dark theme",
  );

  return (
    <button
      type="button"
      className={`button button-secondary button-small theme-toggle${
        className ? ` ${className}` : ""
      }`}
      aria-label={label}
      title={label}
      onClick={() =>
        setPreference("theme", effectiveTheme === "dark" ? "light" : "dark")
      }
    >
      <Icon name={effectiveTheme === "dark" ? "sun" : "moon"} size={18} />
      <span className="visually-hidden">{label}</span>
    </button>
  );
}
