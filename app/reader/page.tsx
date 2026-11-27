import { ReaderClient } from "./reader-client";

export default function ReaderPage() {
  return (
    <section className="page-shell" aria-labelledby="reader-title">
      <p className="eyebrow">Reader</p>
      <h1 id="reader-title">Adaptive reader</h1>
      <p className="lede">
        Provide pasted text, a text-layer PDF, or a PNG/JPEG image. This build
        extracts the source, keeps page and section references, and reports what
        it could not read. It does not generate simplified text, image
        descriptions, cards, or audio yet.
      </p>
      <ReaderClient />
    </section>
  );
}
