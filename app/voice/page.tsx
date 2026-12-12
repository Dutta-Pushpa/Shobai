import type { Metadata } from "next";
import { VoicePageContent } from "@/components/voice/voice-page-content";

export const metadata: Metadata = {
  title: "Voice ledger — Shobai",
  description:
    "Record sales and purchases with a short Bangla or English voice command. Entries stay in this browser.",
};

export default function VoicePage() {
  return <VoicePageContent />;
}
