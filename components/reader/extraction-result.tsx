"use client";

import {
  documentToMarkdown,
  documentToPlainText,
  downloadText,
  safeFilename,
} from "@/lib/export";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { ClarityFeedback } from "@/components/feedback/clarity-feedback";
import { SurveyPrompt } from "@/components/feedback/survey-prompt";
import { Icon } from "@/components/ui/icons";
import { canShare, copyText, shareContent } from "@/lib/browser/capabilities";
import { usePreferences } from "@/components/preferences-provider";
import { AudioReader } from "@/components/reader/audio-reader";
import { LANGUAGE_LABELS } from "@/lib/config";
import {
  excerpt,
  extractKeySentences,
  splitSentences,
} from "@/lib/processing/readability";
import type {
  AdaptationInfo,
  ContentSection,
  ProcessedDocument,
  SourceReference,
} from "@/types/content";
import type { VisionCapability, VisionDescription } from "@/types/vision";
import type { ReadingMode } from "@/types/preferences";

const MODES = [
  { id: "source", label: "Source" },
  { id: "reading", label: "Reading" },
  { id: "cards", label: "Cards" },
  { id: "audio", label: "Audio-first" },
] as const;

const KIND_LABELS = {
  text: "Pasted text",
  pdf: "PDF document",
  image: "Image (machine OCR)",
} as const;

type Mode = (typeof MODES)[number]["id"];

const MODE_BY_PREFERENCE: Record<ReadingMode, Mode> = {
  "simplified-reading": "reading",
  "audio-first": "audio",
  "visual-cards": "cards",
};

function formatSourceRef(reference: SourceReference): string {
  const [base, part] = reference.split("/part:");
  const [kind, number] = base.split(":");
  const label =
    kind === "page"
      ? "Page"
      : kind === "image"
        ? "Image"
        : kind === "text"
          ? "Text block"
          : "Source";
  const primary = number ? `${label} ${number}` : label;
  return part ? `${primary}, part ${part}` : primary;
}

function formatBytes(bytes: number | undefined): string | null {
  if (bytes === undefined) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function SourceRefs({ references }: { references: SourceReference[] }) {
  return (
    <ul className="ref-list" aria-label="Source references">
      {references.map((reference) => (
        <li key={reference}>
          <span className="ref-badge">{formatSourceRef(reference)}</span>
        </li>
      ))}
    </ul>
  );
}

function Uncertainties({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <div className="uncertainty">
      <strong>Uncertainty</strong>
      <ul>
        {notes.map((note, index) => (
          <li key={`${index}-${note}`}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

const ADAPTATION_COPY: Record<
  Exclude<AdaptationInfo["status"], "disabled">,
  { title: string; body: string }
> = {
  not_configured: {
    title: "AI adaptation not configured",
    body: "AI adaptation was requested, but this server has no AI provider configured. Reading and Cards remain source-derived.",
  },
  complete: {
    title: "AI adaptation complete",
    body: "Generated text is labelled separately below. The extracted source remains available and authoritative in the Source tab.",
  },
  partial: {
    title: "AI adaptation is partial",
    body: "Only part of the source was adapted, or some generated items were omitted. Review the warnings and the source before relying on generated text.",
  },
  failed: {
    title: "AI adaptation failed",
    body: "The configured AI provider could not complete a valid adaptation. Source-only views remain available.",
  },
};

function AdaptationNotice({
  adaptation,
  generatedOutputs,
}: {
  adaptation: AdaptationInfo | undefined;
  generatedOutputs: string[];
}) {
  if (!adaptation || adaptation.status === "disabled") return null;
  const copy = ADAPTATION_COPY[adaptation.status];

  return (
    <section
      className={`adaptation-panel adaptation-${adaptation.status}`}
      aria-labelledby="adaptation-title"
    >
      <h3 id="adaptation-title">{copy.title}</h3>
      <p>{copy.body}</p>
      {generatedOutputs.length > 0 ? (
        <p className="field-hint">
          Generated outputs: {generatedOutputs.join(", ")}.
        </p>
      ) : null}
      {adaptation.provider || adaptation.model ? (
        <p className="field-hint">
          Provider: {adaptation.provider ?? "configured provider"}
          {adaptation.model ? ` · Model: ${adaptation.model}` : ""}
        </p>
      ) : null}
      {adaptation.warnings.length > 0 ? (
        <div className="uncertainty">
          <strong>Adaptation notes</strong>
          <ul>
            {adaptation.warnings.map((warning, index) => (
              <li key={`${index}-${warning}`}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function GeneratedBlock({
  label,
  text,
  language,
}: {
  label: string;
  text: string;
  language: ProcessedDocument["language"];
}) {
  return (
    <div className="generated-block">
      <h4>{label}</h4>
      <div className="source-text adapted-text" lang={language}>
        {text}
      </div>
    </div>
  );
}

function SourceView({
  sections,
  language,
}: {
  sections: ContentSection[];
  language: ProcessedDocument["language"];
}) {
  const { t } = usePreferences();
  return (
    <div className="section-list">
      {sections.map((section, index) => (
        <article className="source-section" key={section.id}>
          <div className="section-meta">
            <h3 lang={section.heading ? language : undefined}>
              {section.heading ?? `Section ${index + 1}`}
            </h3>
            <SourceRefs references={section.sourceRefs} />
          </div>
          <div className="source-text" lang={language}>
            {section.originalText}
          </div>
          {section.imageDescriptions.length > 0 ? (
            <div className="source-derived-block">
              <h4>{t("Image description (AI-generated)")}</h4>
              <ul lang={language}>
                {section.imageDescriptions.map((item) => (
                  <li key={item.description}>
                    {item.description}
                    {item.confidenceNote ? ` ${item.confidenceNote}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Uncertainties notes={section.uncertainties} />
        </article>
      ))}
    </div>
  );
}

function ReadingView({
  sections,
  language,
}: {
  sections: ContentSection[];
  language: ProcessedDocument["language"];
}) {
  const hasGenerated = sections.some(
    (section) =>
      Boolean(section.simpleText) || section.keyPoints.length > 0,
  );

  return (
    <div className="reading-view">
      <p className="notice" role="note">
        {hasGenerated ? (
          <>
            <strong>AI-generated reading adaptation.</strong> The generated text
            is not the source. Check names, numbers, warnings, and uncertainty
            notes against the extracted source shown below.
          </>
        ) : (
          <>
            <strong>Source-preserving reading view.</strong> Wording is unchanged.
            AI-generated reading text is not available; the highlighted lines
            are extracted from the source, not generated.
          </>
        )}
      </p>
      <nav aria-label="Sections in this reading view">
        <ol className="reading-nav">
          {sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#reading-${section.id}`}
                lang={section.heading ? language : undefined}
              >
                {section.heading ?? `Section ${index + 1}`}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {sections.map((section, index) => {
        const sentences = splitSentences(section.originalText);
        const keySentences = extractKeySentences(section.originalText, 2);
        const showKeySentences =
          !section.simpleText &&
          keySentences.length > 0 &&
          sentences.length > keySentences.length;
        return (
          <article
            className="reading-section"
            id={`reading-${section.id}`}
            key={section.id}
          >
            <div className="section-meta">
              <h3 lang={section.heading ? language : undefined}>
                {section.heading ?? `Section ${index + 1}`}
              </h3>
              <SourceRefs references={section.sourceRefs} />
            </div>
            {section.simpleText ? (
              <GeneratedBlock
                label="Generated adaptation (AI)"
                text={section.simpleText}
                language={language}
              />
            ) : null}
            {section.keyPoints.length > 0 ? (
              <div className="key-sentences">
                <h4>Key points (AI-generated)</h4>
                <ul lang={language}>
                  {section.keyPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            ) : showKeySentences ? (
              <div className="key-sentences">
                <h4>Key sentences (extracted)</h4>
                <ul lang={language}>
                  {keySentences.map((sentence) => (
                    <li key={sentence}>{sentence}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="source-text reading-text" lang={language}>
              {section.originalText}
            </div>
            <Uncertainties notes={section.uncertainties} />
          </article>
        );
      })}
    </div>
  );
}

function CardsView({
  sections,
  language,
}: {
  sections: ContentSection[];
  language: ProcessedDocument["language"];
}) {
  const [layout, setLayout] = useState<"grid" | "stepper">("grid");
  const [cardIndex, setCardIndex] = useState(0);
  const [stepAnnouncement, setStepAnnouncement] = useState("");
  const { t } = usePreferences();
  const hasGenerated = sections.some(
    (section) =>
      Boolean(section.simpleText) ||
      section.keyPoints.length > 0 ||
      section.definitions.length > 0 ||
      section.imageDescriptions.length > 0,
  );
  const safeIndex = Math.min(cardIndex, Math.max(0, sections.length - 1));
  const activeSection = sections[safeIndex];

  const moveCard = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(sections.length - 1, nextIndex));
    setCardIndex(clamped);
    const target = sections[clamped];
    const heading = target?.heading ?? `Section ${clamped + 1}`;
    setStepAnnouncement(
      `Showing card ${clamped + 1} of ${sections.length}: ${heading}.`,
    );
  };

  const renderCard = (section: ContentSection, index: number) => {
    const keySentences = extractKeySentences(section.originalText, 2);
    const preview =
      keySentences.length > 0
        ? keySentences.join(" ")
        : excerpt(section.originalText);
    return (
      <article className="learning-card" key={section.id}>
        <p className="eyebrow">
          {section.keyPoints.length > 0 ||
          section.definitions.length > 0 ||
          section.simpleText
            ? "AI-generated card"
            : "Source card"}{" "}
          {index + 1}
        </p>
        <h3 lang={section.heading ? language : undefined}>
          {section.heading ?? `Section ${index + 1}`}
        </h3>
        {section.simpleText ? (
          <p className="card-preview generated-card-text" lang={language}>
            {excerpt(section.simpleText, 320)}
          </p>
        ) : (
          <p className="card-preview" lang={language}>
            {preview}
          </p>
        )}
        {section.keyPoints.length > 0 ? (
          <div className="card-key-points">
            <h4>Key points (AI-generated)</h4>
            <ul lang={language}>
              {section.keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {section.definitions.length > 0 ? (
          <div className="card-definitions">
            <h4>Definitions (AI-generated)</h4>
            <dl lang={language}>
              {section.definitions.map((definition) => (
                <div key={`${definition.term}-${definition.explanation}`}>
                  <dt>{definition.term}</dt>
                  <dd>{definition.explanation}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
        {section.imageDescriptions.length > 0 ? (
          <div className="card-image-descriptions">
            <h4>{t("Image descriptions (AI-generated)")}</h4>
            <ul lang={language}>
              {section.imageDescriptions.map((description) => (
                <li key={description.description}>
                  {description.description}
                  {description.confidenceNote
                    ? ` ${description.confidenceNote}`
                    : ""}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <SourceRefs references={section.sourceRefs} />
        <Uncertainties notes={section.uncertainties} />
      </article>
    );
  };

  return (
    <div className="cards-view">
      <p className="notice" role="note">
        {hasGenerated ? (
          <>
            <strong>Cards with AI-generated content.</strong> Key points,
            definitions, and image descriptions are generated adaptations, not
            source facts. Each card keeps its source reference and the source
            remains available.
          </>
        ) : (
          <>
            <strong>Source cards, not AI summaries.</strong> Each card uses
            extracted source sentences and its original reference. AI-generated
            key points are not available.
          </>
        )}
      </p>

      {sections.length > 1 ? (
        <div
          className="cards-toolbar"
          role="group"
          aria-label="Cards layout"
        >
          <button
            type="button"
            className={`button button-secondary button-small${layout === "grid" ? " is-selected" : ""}`}
            aria-pressed={layout === "grid"}
            onClick={() => setLayout("grid")}
          >
            All cards ({sections.length})
          </button>
          <button
            type="button"
            className={`button button-secondary button-small${layout === "stepper" ? " is-selected" : ""}`}
            aria-pressed={layout === "stepper"}
            onClick={() => setLayout("stepper")}
          >
            Card-by-card
          </button>
        </div>
      ) : null}

      {layout === "stepper" && activeSection ? (
        <div className="card-stepper">
          <div className="card-stepper-controls">
            <button
              type="button"
              className="button button-secondary button-small"
              disabled={safeIndex <= 0}
              onClick={() => moveCard(safeIndex - 1)}
            >
              Previous card
            </button>
            <p className="field-hint card-counter">
              Card {safeIndex + 1} of {sections.length}
            </p>
            <button
              type="button"
              className="button button-secondary button-small"
              disabled={safeIndex >= sections.length - 1}
              onClick={() => moveCard(safeIndex + 1)}
            >
              Next card
            </button>
          </div>
          <p className="visually-hidden" role="status" aria-live="polite">
            {stepAnnouncement}
          </p>
          {renderCard(activeSection, safeIndex)}
        </div>
      ) : (
        <div className="learning-card-grid">
          {sections.map((section, index) => renderCard(section, index))}
        </div>
      )}
    </div>
  );
}

function VisionPanel({
  capability,
  description,
  describing,
  error,
  onDescribe,
  language,
}: {
  capability: VisionCapability | null;
  description: VisionDescription | null;
  describing: boolean;
  error: string | null;
  onDescribe: () => void;
  language: ProcessedDocument["language"];
}) {
  const { t } = usePreferences();

  return (
    <section className="vision-panel" aria-labelledby="vision-panel-title">
      <h3 id="vision-panel-title">{t("AI image description")}</h3>

      {description ? (
        <>
          <p className="notice" role="note">
            {t(
              "This description was generated by an AI model from the uploaded image. It is not source text. Check it against the image before relying on it.",
            )}
          </p>
          <div
            className="vision-description"
            lang={language === "bn" || language === "en" ? language : undefined}
          >
            <h4>{t("Summary")}</h4>
            <p>{description.summary}</p>
            {description.details.length > 0 ? (
              <>
                <h4>{t("Layout and relationships")}</h4>
                <ul>
                  {description.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {description.equations.length > 0 ? (
              <>
                <h4>{t("Equations")}</h4>
                <dl>
                  {description.equations.map((equation) => (
                    <div key={`${equation.expression}-${equation.spoken}`}>
                      <dt>
                        <span lang="en">{equation.expression}</span>
                      </dt>
                      <dd>{equation.spoken}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : null}
            {description.labels.length > 0 ? (
              <>
                <h4>{t("Visible labels")}</h4>
                <p>{description.labels.join(" · ")}</p>
              </>
            ) : null}
            {description.uncertainties.length > 0 ? (
              <>
                <h4>{t("What the model could not read")}</h4>
                <ul>
                  {description.uncertainties.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </>
      ) : capability === null ? (
        <p className="field-hint" role="status" aria-live="polite">
          {t("Checking whether AI image description is available…")}
        </p>
      ) : capability.configured ? (
        <>
          <p className="field-hint">
            {t(
              "Send this image to the configured vision model to get a structured description for the Audio-first and Cards views. The extracted text is not replaced.",
            )}
          </p>
          <button
            type="button"
            className="button button-secondary"
            disabled={describing}
            onClick={onDescribe}
          >
            {describing ? t("Describing image…") : t("Describe this image with AI")}
          </button>
          <p className="field-hint" role="status" aria-live="polite">
            {describing ? t("The image is being described. This can take a few seconds.") : ""}
          </p>
        </>
      ) : (
        <p className="field-hint">
          {t(
            "AI image description is not configured on this deployment. Text extraction and the other views are still available.",
          )}
        </p>
      )}

      {error ? (
        <div className="error-summary" role="alert">
          <strong>{t("Image description did not complete")}</strong>
          <p>{error}</p>
        </div>
      ) : null}
    </section>
  );
}

export function ExtractionResult({
  document,
  onReset,
  vision,
}: {
  document: ProcessedDocument;
  onReset: () => void;
  vision?: {
    capability: VisionCapability | null;
    description: VisionDescription | null;
    describing: boolean;
    error: string | null;
    onDescribe: () => void;
  };
}) {
  const { preferences, hydrated, setPreference, t } = usePreferences();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const appliedDefaultFor = useRef<string | null>(null);
  const [mode, setMode] = useState<Mode>("source");
  const [copyStatus, setCopyStatus] = useState("");
  const byteLabel = formatBytes(document.source.byteSize);

  const handleCopySource = async () => {
    const plainText = document.sections
      .map((section) =>
        section.heading
          ? `${section.heading}\n\n${section.originalText}`
          : section.originalText,
      )
      .join("\n\n");
    setCopyStatus(
      (await copyText(plainText))
        ? t("Extracted source text copied.")
        : t("Could not access clipboard. Select text in the Source tab."),
    );
  };

  const shareData = {
    title: document.title ?? "Shobai",
    text: documentToPlainText(document),
  };
  const [shareSupported, setShareSupported] = useState(false);
  useEffect(() => {
    // navigator.share only exists in the browser; check after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShareSupported(canShare({ title: "Shobai", text: "Shobai" }));
  }, []);

  const handleShare = async () => {
    const outcome = await shareContent(shareData);
    if (outcome === "failed") {
      setCopyStatus(t("Sharing did not work. Use Copy source instead."));
    }
  };

  useEffect(() => {
    headingRef.current?.focus();
  }, [document.id]);

  useEffect(() => {
    if (!hydrated || appliedDefaultFor.current === document.id) return;
    appliedDefaultFor.current = document.id;
    setMode(MODE_BY_PREFERENCE[preferences.defaultMode]);
  }, [document.id, hydrated, preferences.defaultMode]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % MODES.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + MODES.length) % MODES.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = MODES.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setMode(MODES[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section className="reader-panel result-panel" aria-labelledby="result-title">
      <div className="result-header">
        <div>
          <p className="eyebrow">{t("Extracted source")}</p>
          <h2
            id="result-title"
            ref={headingRef}
            tabIndex={-1}
            lang={document.title ? document.language : undefined}
          >
            {document.title ?? t("Untitled source")}
          </h2>
          <p className="file-meta">
            <span>{t(KIND_LABELS[document.source.kind])}</span>
            <span aria-hidden="true"> · </span>
            <span>{LANGUAGE_LABELS[document.language]}</span>
            {document.source.pageCount ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>
                  {t("{count} pages").replace(
                    "{count}",
                    String(document.source.pageCount),
                  )}
                </span>
              </>
            ) : null}
            {byteLabel ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>{byteLabel}</span>
              </>
            ) : null}
            {document.source.filename ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>{document.source.filename}</span>
              </>
            ) : null}
          </p>
        </div>
        <p className={`badge badge-${document.report.extractionStatus}`}>
          {document.report.extractionStatus === "complete"
            ? t("Extraction complete")
            : document.report.extractionStatus === "partial"
              ? t("Partial extraction")
              : t("Extraction failed")}
        </p>
      </div>

      {document.report.warnings.length > 0 ? (
        <section className="warning-panel" aria-labelledby="warnings-title">
          <h3 id="warnings-title">{t("Processing warnings")}</h3>
          <ul>
            {document.report.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <AdaptationNotice
        adaptation={document.adaptation}
        generatedOutputs={document.report.generatedOutputs}
      />

      {vision && document.source.kind === "image" ? (
        <VisionPanel
          capability={vision.capability}
          description={vision.description}
          describing={vision.describing}
          error={vision.error}
          onDescribe={vision.onDescribe}
          language={document.language}
        />
      ) : null}

      <div className="result-toolbar">
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={() => void handleCopySource()}
        >
          <Icon name="copy" size={18} /> {t("Copy source")}
        </button>
        {shareSupported ? (
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => void handleShare()}
          >
            <Icon name="share" size={18} /> {t("Share")}
          </button>
        ) : null}
        <details
          className="menu"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.removeAttribute("open");
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              event.currentTarget.removeAttribute("open");
            }
          }}
        >
          <summary className="button button-secondary button-small">
            <Icon name="download" size={18} /> {t("Download or print")}
          </summary>
          <div
            className="menu-panel"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest(".menu-item")) {
                const details = event.currentTarget.closest("details");
                details?.removeAttribute("open");
                details?.querySelector("summary")?.focus();
              }
            }}
          >
            <button
              type="button"
              className="menu-item"
              onClick={() =>
                downloadText(
                  safeFilename(document.title, "md"),
                  documentToMarkdown(document),
                  "text/markdown",
                )
              }
            >
              {t("Download Markdown")}
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() =>
                downloadText(
                  safeFilename(document.title, "txt"),
                  documentToPlainText(document),
                  "text/plain",
                )
              }
            >
              {t("Download source text")}
            </button>
            <button type="button" className="menu-item" onClick={() => window.print()}>
              {t("Print view")}
            </button>
          </div>
        </details>
        <details
          className="menu"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.removeAttribute("open");
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              event.currentTarget.removeAttribute("open");
            }
          }}
        >
          <summary className="button button-secondary button-small">
            <span aria-hidden="true">Aa</span> {t("Quick reading adjustments")}
          </summary>
          <div className="menu-panel" role="group" aria-label={t("Quick reading adjustments")}>
            <button
              type="button"
              className="menu-item"
              aria-pressed={preferences.largerText}
              onClick={() => setPreference("largerText", !preferences.largerText)}
            >
              {t("Larger text")}
            </button>
            <button
              type="button"
              className="menu-item"
              aria-pressed={preferences.increasedSpacing}
              onClick={() => setPreference("increasedSpacing", !preferences.increasedSpacing)}
            >
              {t("Extra spacing")}
            </button>
            <button
              type="button"
              className="menu-item"
              aria-pressed={preferences.highContrast}
              onClick={() => setPreference("highContrast", !preferences.highContrast)}
            >
              {t("High contrast")}
            </button>
          </div>
        </details>
      </div>
      {copyStatus ? (
        <p className="field-hint" role="status" aria-live="polite">
          {copyStatus}
        </p>
      ) : null}

      <div className="mode-tabs" role="tablist" aria-label={t("Content views")}>
        {MODES.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`mode-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={mode === item.id}
            aria-controls="mode-panel"
            tabIndex={mode === item.id ? 0 : -1}
            className={`mode-tab${mode === item.id ? " is-active" : ""}`}
            onClick={() => setMode(item.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      <div
        id="mode-panel"
        role="tabpanel"
        aria-labelledby={`mode-tab-${mode}`}
        tabIndex={0}
        className="mode-panel"
      >
        {mode === "source" ? (
          <SourceView
            sections={document.sections}
            language={document.language}
          />
        ) : null}
        {mode === "reading" ? (
          <ReadingView
            sections={document.sections}
            language={document.language}
          />
        ) : null}
        {mode === "cards" ? (
          <CardsView
            sections={document.sections}
            language={document.language}
          />
        ) : null}
        {mode === "audio" ? <AudioReader document={document} /> : null}
      </div>

      <SurveyPrompt key={document.id} context={{ surface: "reader", language: document.language }} />

      <ClarityFeedback
        context={{
          surface: "reader",
          mode,
          language: document.language,
          sourceKind: document.source.kind,
          extractionStatus: document.report.extractionStatus,
          adaptationStatus: document.adaptation?.status ?? "disabled",
        }}
      />

      <div className="form-actions">
        <button type="button" className="button button-secondary" onClick={onReset}>
          {t("Process different content")}
        </button>
      </div>
    </section>
  );
}
