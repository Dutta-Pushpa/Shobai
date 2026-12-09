import type { Metadata } from "next";
import { CommunicationContent } from "@/components/communication/communication-content";

export const metadata: Metadata = {
  title: "Communication cards — Shobai",
  description:
    "Local, browser-stored communication cards with optional browser speech. Not a medical device or a sign-language translation.",
};

export default function CommunicationPage() {
  return <CommunicationContent />;
}
