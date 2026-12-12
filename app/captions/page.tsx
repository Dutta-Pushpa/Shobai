import type { Metadata } from "next";
import { CaptionsPageContent } from "@/components/captions/captions-page-content";

export const metadata: Metadata = {
  title: "Near-live captions — Shobai",
  description:
    "Browser-based near-live speech captions with a recorded transcription fallback. Not a sign-language translation.",
};

export default function CaptionsPage() {
  return <CaptionsPageContent />;
}
