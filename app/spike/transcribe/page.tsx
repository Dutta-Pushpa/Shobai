import type { Metadata } from "next";
import Link from "next/link";
import { TranscribeSpikeClient } from "./transcribe-spike-client";

export const metadata: Metadata = {
  title: "Local transcription spike — Shobai",
  description:
    "Experimental, local-only audio transcription test using Whisper in a Web Worker.",
  robots: { index: false, follow: false },
};

export default function TranscribeSpikePage() {
  return (
    <section className="page-shell" aria-labelledby="spike-title">
      <p className="eyebrow">Experimental spike · not part of the reader</p>
      <h1 id="spike-title">Local audio transcription test</h1>
      <p className="lede">
        This page runs Whisper in your browser to test whether local Bangla and
        English transcription is accurate and fast enough to become a real
        feature. It is a measurement tool, not a product commitment or a
        supported reader feature.
      </p>

      <div className="notice">
        <p>
          <strong>No media upload.</strong> The audio is decoded and transcribed
          in this tab. The first run downloads model files from Hugging Face;
          after that, the browser cache can reuse them. There are no accounts,
          no server-side document storage, and no transcript logging.
        </p>
      </div>

      <TranscribeSpikeClient />

      <p className="field-hint">
        <Link href="/reader">Back to the reader</Link>
      </p>
    </section>
  );
}
