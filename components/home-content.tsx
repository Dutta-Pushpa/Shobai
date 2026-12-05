"use client";

import Link from "next/link";
import { usePreferences } from "@/components/preferences-provider";

export function HomeContent() {
  const { messages } = usePreferences();
  const { home } = messages;

  return (
    <div className="page-shell">
      <section className="hero-grid" aria-labelledby="page-title">
        <div className="hero">
          <p className="eyebrow">{home.eyebrow}</p>
          <h1 id="page-title">{home.title}</h1>
          <p className="lede">{home.lede}</p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/reader">
              {home.ctaPrimary}
            </Link>
            <Link className="button button-secondary" href="/communication">
              {home.ctaCommunication}
            </Link>
            <Link className="button button-secondary" href="/settings">
              {home.ctaSettings}
            </Link>
          </div>
          <div className="notice" role="status">
            <strong>{home.statusTitle}</strong>
            <p>{home.statusBody}</p>
          </div>
        </div>

        <aside className="hero-showcase" aria-labelledby="workflow-title">
          <h2 id="workflow-title">{home.workflowTitle}</h2>
          <ol className="workflow-steps">
            {home.workflowSteps.map((item) => (
              <li className="workflow-step" key={item.step}>
                <span className="step-number" aria-hidden="true">
                  {item.step}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="formats-panel">
            <h3>{home.formatsTitle}</h3>
            <dl className="formats-list">
              {home.formatsList.map((fmt) => (
                <div className="format-chip" key={fmt.label}>
                  <dt>{fmt.label}</dt>
                  <dd>{fmt.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </section>

      <div className="card-grid" aria-label="What this build does">
        {home.pillars.map((pillar) => (
          <article
            className={`card${pillar.decorative ? " decorative" : ""}`}
            key={pillar.title}
          >
            <h2>{pillar.title}</h2>
            <p>{pillar.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
