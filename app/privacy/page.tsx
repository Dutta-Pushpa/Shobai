import type { Metadata } from "next";
import { PrivacyContent } from "@/components/privacy/privacy-content";

export const metadata: Metadata = {
  title: "Privacy notice — Shobai",
  description:
    "Plain-language privacy notice for Shobai: what is processed, what is stored, and when optional providers receive text.",
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
