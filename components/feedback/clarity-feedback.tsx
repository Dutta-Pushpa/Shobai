"use client";

import { useId, useState, type FormEvent } from "react";
import { usePreferences } from "@/components/preferences-provider";
import { Icon } from "@/components/ui/icons";
import { collectEnvironment } from "@/lib/feedback/environment";
import {
  FEEDBACK_LIMITS,
  type FeedbackCategory,
  type FeedbackContext,
  type FeedbackEnvironment,
  type FeedbackKind,
} from "@/lib/validation/feedback";

type PanelKind = Exclude<FeedbackKind, "survey">;

function defaultCategoryForSurface(context: FeedbackContext): FeedbackCategory {
  if (context.surface === "communication") return "communication";
  if (context.mode === "cards") return "cards";
  if (context.mode === "audio") return "audio";
  if (context.mode === "source") return "extraction";
  if (context.mode === "reading") return "reading-clarity";
  return "general";
}

type SubmitResult = { ok: true; stored?: string } | { ok: false; message: string };

/** Sends one feedback item. Shared by the panel and the survey prompt. */
export async function sendFeedback(payload: unknown): Promise<SubmitResult> {
  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as {
      stored?: string;
      error?: { message?: string };
    } | null;
    if (!response.ok) {
      return { ok: false, message: body?.error?.message ?? "" };
    }
    return { ok: true, stored: body?.stored };
  } catch {
    return { ok: false, message: "" };
  }
}

/**
 * Feedback form with four kinds: a clarity rating, a suggestion, a bug report,
 * and a feature request. Used inline after results and inside the site-wide
 * feedback dialog. It never sends document text.
 */
export function FeedbackPanel({
  context,
  initialKind = "rating",
  startOpen = false,
  headingLevel = 3,
  onDone,
}: {
  context: FeedbackContext;
  initialKind?: PanelKind;
  startOpen?: boolean;
  headingLevel?: 2 | 3;
  onDone?: () => void;
}) {
  const { t, uiLanguage } = usePreferences();
  const id = useId();
  const [open, setOpen] = useState(startOpen);
  const [kind, setKind] = useState<PanelKind>(initialKind);
  const [rating, setRating] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackCategory>(() =>
    defaultCategoryForSurface(context),
  );
  const [comment, setComment] = useState("");
  const [attachEnvironment, setAttachEnvironment] = useState(true);
  const [environment] = useState<FeedbackEnvironment | null>(() =>
    typeof window === "undefined" ? null : collectEnvironment(uiLanguage),
  );
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");

  const kinds: Array<{ value: PanelKind; label: string }> = [
    { value: "rating", label: t("Rate clarity") },
    { value: "suggestion", label: t("Suggestion") },
    { value: "bug", label: t("Report a problem") },
    { value: "feature", label: t("Request a feature") },
  ];
  const ratings = [
    { value: 1, label: t("1 — Hard to use") },
    { value: 2, label: t("2 — Needs work") },
    { value: 3, label: t("3 — Okay") },
    { value: 4, label: t("4 — Helpful") },
    { value: 5, label: t("5 — Very clear") },
  ];
  const categories: Array<{ value: FeedbackCategory; label: string }> = [
    { value: "reading-clarity", label: t("Reading clarity") },
    { value: "extraction", label: t("Text / PDF / OCR extraction") },
    { value: "cards", label: t("Learning cards") },
    { value: "audio", label: t("Audio & speech") },
    { value: "accessibility", label: t("Keyboard / accessibility") },
    { value: "communication", label: t("Communication cards") },
    { value: "general", label: t("General experience") },
  ];

  const commentLabel =
    kind === "bug"
      ? t("What went wrong? What did you expect?")
      : kind === "feature"
        ? t("What would you like Shobai to do?")
        : kind === "suggestion"
          ? t("Your suggestion")
          : t("Short note (optional)");

  const buildPayload = () => ({
    kind,
    rating: kind === "rating" ? rating ?? undefined : undefined,
    category,
    comment: comment.trim() || undefined,
    context,
    environment: kind === "bug" && attachEnvironment && environment ? environment : undefined,
  });

  const validationMessage = (): string | null => {
    if (kind === "rating" && !rating) return t("Choose a clarity rating from 1 to 5 before sending.");
    if (kind !== "rating" && !comment.trim()) return t("Add a short description before sending.");
    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = validationMessage();
    if (problem) {
      setStatus("error");
      setStatusMessage(problem);
      return;
    }
    setStatus("sending");
    setStatusMessage("");
    const result = await sendFeedback(buildPayload());
    if (!result.ok) {
      setStatus("error");
      setStatusMessage(
        `${result.message ? `${result.message} ` : ""}${t(
          "Could not send feedback right now. You can still download it as a file.",
        )}`,
      );
      return;
    }
    setStatus("sent");
    setStatusMessage(
      result.stored === "webhook"
        ? t("Thank you. Your feedback was sent to the team.")
        : result.stored === "aggregate"
          ? t("Thank you. Your rating and area were counted. Notes are not stored in this setup.")
          : t("Thank you. This build has no feedback store configured, so nothing was saved. Download the file if you want a copy."),
    );
    onDone?.();
  };

  const handleDownloadJson = () => {
    const blob = new Blob(
      [JSON.stringify({ ...buildPayload(), exportedAt: new Date().toISOString() }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `shobai-feedback-${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatusMessage(t("Downloaded feedback file to your device."));
  };

  const Heading = headingLevel === 2 ? "h2" : "h3";
  const titleId = `${id}-title`;
  const formId = `${id}-form`;

  return (
    <section className="feedback-panel" aria-labelledby={titleId}>
      <div className="feedback-header">
        <div>
          <Heading id={titleId}>
            <Icon name="feedback" /> {t("Help improve Shobai")}
          </Heading>
          <p className="field-hint">
            {t("Rate clarity, suggest an idea, or report a problem. It takes under a minute.")}
          </p>
        </div>
        {startOpen ? null : (
          <button
            type="button"
            className="button button-secondary button-small"
            aria-expanded={open}
            aria-controls={formId}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? t("Hide feedback form") : t("Give feedback")}
          </button>
        )}
      </div>

      {open ? (
        <form id={formId} className="feedback-form" onSubmit={handleSubmit} noValidate>
          <fieldset className="form-group">
            <legend>{t("Type of feedback")}</legend>
            <div className="segmented" role="radiogroup">
              {kinds.map((option) => (
                <label
                  key={option.value}
                  className={`segment${kind === option.value ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name={`${id}-kind`}
                    value={option.value}
                    checked={kind === option.value}
                    onChange={() => {
                      setKind(option.value);
                      setStatus("idle");
                      setStatusMessage("");
                    }}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {kind === "rating" ? (
            <fieldset className="form-group">
              <legend>{t("Clarity rating (1 to 5)")}</legend>
              <div className="rating-row">
                {ratings.map((option) => (
                  <label
                    key={option.value}
                    className={`rating-pill${rating === option.value ? " is-selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name={`${id}-rating`}
                      value={option.value}
                      checked={rating === option.value}
                      onChange={() => {
                        setRating(option.value);
                        if (status === "error") setStatus("idle");
                      }}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="form-group">
            <label htmlFor={`${id}-category`}>{t("Area")}</label>
            <select
              id={`${id}-category`}
              value={category}
              onChange={(event) => setCategory(event.target.value as FeedbackCategory)}
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor={`${id}-comment`}>{commentLabel}</label>
            <textarea
              id={`${id}-comment`}
              rows={3}
              maxLength={FEEDBACK_LIMITS.maxCommentChars}
              value={comment}
              aria-describedby={`${id}-comment-hint`}
              onChange={(event) => setComment(event.target.value)}
            />
            <p className="field-hint" id={`${id}-comment-hint`}>
              {t("Do not include names, contact details, or document text.")}{" "}
              {comment.length} / {FEEDBACK_LIMITS.maxCommentChars} {t("characters")}
            </p>
          </div>

          {kind === "bug" && environment ? (
            <label className="choice choice-block">
              <input
                type="checkbox"
                checked={attachEnvironment}
                onChange={(event) => setAttachEnvironment(event.target.checked)}
              />
              <span>
                <strong>{t("Attach technical details")}</strong>
                <span className="choice-description">
                  {t("Page {page}, browser {browser}, screen {viewport}, interface {lang}. Nothing else is attached.")
                    .replace("{page}", environment.page)
                    .replace("{browser}", environment.browser)
                    .replace("{viewport}", t(environment.viewport))
                    .replace("{lang}", environment.uiLanguage)}
                </span>
              </span>
            </label>
          ) : null}

          <div className="form-actions">
            <button
              type="submit"
              className="button button-primary button-small"
              disabled={status === "sending" || status === "sent"}
            >
              {status === "sending"
                ? t("Sending…")
                : status === "sent"
                  ? t("Feedback sent")
                  : t("Submit feedback")}
            </button>
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={handleDownloadJson}
            >
              {t("Download feedback JSON")}
            </button>
          </div>

          <p
            className={`status-region${status === "error" ? " status-error" : status === "sent" ? " status-success" : ""}`}
            role="status"
            aria-live="polite"
          >
            {statusMessage}
          </p>
        </form>
      ) : null}
    </section>
  );
}

/** Backwards-compatible inline entry point used after results and on pages. */
export function ClarityFeedback({ context }: { context: FeedbackContext }) {
  return <FeedbackPanel context={context} />;
}
