import type { Metadata } from "next";
import { SignsPageContent } from "@/components/signs/signs-page-content";

export const metadata: Metadata = {
  title: "Sign and pictogram lookup — Shobai",
  description:
    "A curated pictogram phrase board for quick communication. Not Bangla Sign Language and not a sign-language translation.",
};

export default function SignsPage() {
  return <SignsPageContent />;
}
