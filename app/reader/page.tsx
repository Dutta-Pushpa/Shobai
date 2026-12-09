import type { Metadata } from "next";
import { ReaderPageContent } from "./reader-page-content";

export const metadata: Metadata = {
  title: "Adaptive reader — Shobai",
  description:
    "Extract text, PDF, and image content into a source-first reader with accessible views and optional AI adaptation.",
};

export default function ReaderPage() {
  return <ReaderPageContent />;
}
