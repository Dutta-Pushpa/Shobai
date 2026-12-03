import Link from "next/link";

export default function HomePage() {
  return (
    <div className="page-shell">
      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">Accessibility, shaped around you</p>
        <h1 id="page-title">One world. Different ways to access it.</h1>
        <p className="lede">
          Shobai (সবাই) is being built to make supported digital information
          easier to read, hear, and learn from—with access preferences chosen by
          each person.
        </p>
        <div className="notice" role="status">
          <strong>Extraction and source views are implemented</strong>
          <p>
            Paste text, upload a text-layer or scanned PDF (up to 10 OCR&apos;d
            pages), or upload a PNG/JPEG image. Inspect the extracted source and
            references, use the Reading and Cards views, and try browser speech or
            an optional configured server voice. AI image descriptions are not
            implemented, and live server speech quality has not been validated.
          </p>
        </div>
        <div className="hero-actions">
          <Link className="button button-primary" href="/reader">
            Extract source text
          </Link>
          <Link className="button button-secondary" href="/settings">
            Choose preferences
          </Link>
        </div>
        <div className="card-grid" aria-label="What this build does">
          <article className="card">
            <h2>Keep the source visible</h2>
            <p>
              Extracted text stays separate from any generated adaptation. Page
              and section references are retained where the format allows.
            </p>
          </article>
          <article className="card">
            <h2>Report the limits</h2>
            <p>
              Empty PDF pages, low-confidence image OCR, language mismatches, and
              size limits are stated instead of hidden.
            </p>
          </article>
          <article className="card decorative">
            <h2>Show what is missing</h2>
            <p>
              AI image descriptions are not implemented. Server speech is
              optional and has not been validated with a live Bangla voice here.
              Browser speech depends on the voices installed on the device. No
              control pretends otherwise.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
