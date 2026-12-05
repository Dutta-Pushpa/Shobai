import type { Metadata } from "next";
import { CommunicationBoard } from "@/components/communication/communication-board";

export const metadata: Metadata = {
  title: "Communication cards — Shobai",
  description:
    "Local, browser-stored communication cards with optional browser speech. Not a medical device or a sign-language translation.",
};

export default function CommunicationPage() {
  return (
    <section className="page-shell" aria-labelledby="communication-title">
      <p className="eyebrow">Optional communication support</p>
      <h1 id="communication-title">Communication cards</h1>
      <p className="lede">
        Show or read a short phrase when speaking is difficult. Cards are
        user-controlled, stored locally, and clearly separate from extracted
        source content and AI adaptation.
      </p>
      <CommunicationBoard />
    </section>
  );
}
