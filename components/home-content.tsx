"use client";

import Image from "next/image";
import Link from "next/link";
import { usePreferences } from "@/components/preferences-provider";
import { Icon, type IconName } from "@/components/ui/icons";

const PILLAR_ICONS: IconName[] = ["reader", "cards", "audio", "privacy", "chat", "settings"];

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
            <Link className="button button-primary button-large" href="/reader">
              <Icon name="reader" /> {home.ctaPrimary}
            </Link>
            <Link className="hero-link" href="/communication">
              <Icon name="chat" size={18} /> {home.ctaCommunication}
            </Link>
            <Link className="hero-link" href="/settings">
              <Icon name="settings" size={18} /> {home.ctaSettings}
            </Link>
          </div>
          <div className="hero-actions hero-actions-secondary">
            <Link className="hero-link" href="/voice">
              <Icon name="mic" size={18} /> {home.ctaVoice}
            </Link>
            <Link className="hero-link" href="/captions">
              <Icon name="text" size={18} /> {home.ctaCaptions}
            </Link>
            <Link className="hero-link" href="/signs">
              <Icon name="cards" size={18} /> {home.ctaSigns}
            </Link>
          </div>
          <div className="notice">
            <strong>{home.statusTitle}</strong>
            <p>{home.statusBody}</p>
          </div>
        </div>

        <aside className="hero-showcase" aria-labelledby="workflow-title">
          <Image
            className="showcase-logo"
            src="/brand/shobai-logo.jpeg"
            alt={home.logoAlt}
            width={586}
            height={803}
            sizes="(max-width: 900px) 40vw, 180px"
          />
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
        {home.pillars.map((pillar, index) => (
          <article
            className={`card${pillar.decorative ? " decorative" : ""}`}
            key={pillar.title}
          >
            <h2>
              <Icon name={PILLAR_ICONS[index % PILLAR_ICONS.length]} /> {pillar.title}
            </h2>
            <p>{pillar.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
