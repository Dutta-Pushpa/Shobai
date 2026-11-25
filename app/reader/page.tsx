export default function ReaderPage() {
  return (
    <section className="page-shell" aria-labelledby="reader-title">
      <p className="eyebrow">Reader</p>
      <h1 id="reader-title">Adaptive reader</h1>
      <div className="notice">
        <strong>Not implemented yet</strong>
        <p>
          Text submission, supported-file upload, extraction, AI transformations,
          audio playback, learning cards, and the quality report are planned work.
          No content is uploaded or processed on this page.
        </p>
      </div>
      <h2>Planned flow</h2>
      <ol>
        <li>Provide supported content and choose access preferences.</li>
        <li>Review extracted source information and processing warnings.</li>
        <li>Switch between genuinely different accessible presentations.</li>
      </ol>
    </section>
  );
}
