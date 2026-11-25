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
          <strong>Project scaffold</strong>
          <p>
            The reader, file processing, AI transformations, and audio features
            are not implemented yet. This page is an honest starting point, not a
            live processing demo.
          </p>
        </div>
        <div className="card-grid" aria-label="Product direction">
          <article className="card">
            <h2>Keep the source visible</h2>
            <p>Generated explanations should stay distinct from source content.</p>
          </article>
          <article className="card">
            <h2>Choose how to access it</h2>
            <p>Planned modes: simplified reading, audio-first, and learning cards.</p>
          </article>
          <article className="card">
            <h2>Show uncertainty</h2>
            <p>Processing limits and unclear content should never be hidden.</p>
          </article>
        </div>
        <p><Link href="/reader">View the reader development status</Link></p>
      </section>
    </div>
  );
}
