import type { Metadata } from "next";
import { SettingsPageContent } from "./settings-page-content";

export const metadata: Metadata = {
  title: "Preferences — Shobai",
  description:
    "Choose reading, contrast, spacing, language, and keyboard preferences stored in this browser.",
};

export default function SettingsPage() {
  return <SettingsPageContent />;
}
