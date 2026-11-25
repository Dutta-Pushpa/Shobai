const preferenceGroups = [
  { title: "Reading", options: "Simplified language, larger text, increased spacing" },
  { title: "Vision", options: "High contrast, image descriptions, screen-reader structure" },
  { title: "Hearing", options: "Captions, transcripts, visual alerts" },
  { title: "Interaction", options: "Voice input, keyboard-first navigation, larger controls" },
  { title: "Language and format", options: "Bangla, English, audio-first, simplified reading, visual cards" },
];

export default function SettingsPage() {
  return (
    <section className="page-shell" aria-labelledby="preferences-title">
      <p className="eyebrow">Preferences</p>
      <h1 id="preferences-title">Choose what works for you</h1>
      <p className="lede">
        Preferences are planned to be optional, combinable, and editable—not a
        disability profile. This scaffold does not save selections yet.
      </p>
      <div className="card-grid">
        {preferenceGroups.map((group) => (
          <article className="card" key={group.title}>
            <h2>{group.title}</h2>
            <p>{group.options}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
