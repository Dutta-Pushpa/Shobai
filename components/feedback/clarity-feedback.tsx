"use client";

import { useState, type FormEvent } from "react";
import { usePreferences } from "@/components/preferences-provider";
import {
  FEEDBACK_LIMITS,
  type FeedbackCategory,
  type FeedbackContext,
} from "@/lib/validation/feedback";

const RATING_OPTIONS = [
  { value: 1, label: "1 — Hard to use" },
  { value: 2, label: "2 — Needs work" },
  { value: 3, label: "3 — Okay" },
  { value: 4, label: "4 — Helpful" },
  { value: 5, label: "5 — Very clear" },
] as const;

const CATEGORY_OPTIONS: Array<{ value: FeedbackCategory; label: string }> = [
  { value: "reading-clarity", label: "Reading clarity" },
  { value: "extraction", label: "Text / PDF / OCR extraction" },
  { value: "cards", label: "Learning cards" },
  { value: "audio", label: "Audio & speech" },
  { value: "accessibility", label: "Keyboard / accessibility" },
  { value: "communication", label: "Communication cards" },
  { value: "general", label: "General experience" },
];

function defaultCategoryForSurface(
  context: FeedbackContext,
): FeedbackCategory {
  if (context.surface === "communication") return "communication";
  if (context.mode === "cards") return "cards";
  if (context.mode === "audio") return "audio";
  if (context.mode === "source") return "extraction";
  if (context.mode === "reading") return "reading-clarity";
  return "general";
}

export function ClarityFeedback({ context }: { context: FeedbackContext }) {
  const { t } = usePreferences();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackCategory>(() =>
    defaultCategoryForSurface(context),
  );
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [statusMessage, setStatusMessage] = useState("");

  const buildPayload = () => ({
    rating: rating ?? 5,
    category,
    comment: comment.trim() || undefined,
    context,
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rating) {
      setStatus("error");
      setStatusMessage("Choose a clarity rating from 1 to 5 before sending.");
      return;
    }

    setStatus("sending");
    setStatusMessage("");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const body = (await response.json().catch(() => null)) as {
        stored?: "webhook" | "aggregate" | "none";
        error?: { message?: string };
      } | null;
      if (!response.ok) {
        throw new Error(
          body?.error?.message ?? "Could not send feedback right now.",
        );
      }
      setStatus("sent");
      if (body?.stored === "webhook") {
        setStatusMessage(
          "Thank you. Your feedback and optional note were sent to the configured feedback endpoint.",
        );
      } else if (body?.stored === "aggregate") {
        setStatusMessage(
          "Thank you. Your rating and area were recorded. The optional note and view metadata were not stored.",
        );
      } else {
        setStatusMessage(
          "Thank you. Feedback was accepted, but this build has no feedback store configured, so nothing was saved. Download the JSON if you want a copy.",
        );
      }
    } catch (error) {
      setStatus("error");
      setStatusMessage(
        error instanceof Error && error.message
          ? `${error.message} You can still download the feedback JSON locally.`
          : "Could not reach the feedback endpoint. You can still download the feedback JSON locally.",
      );
    }
  };

  const handleDownloadJson = () => {
    if (!rating) {
      setStatus("error");
      setStatusMessage("Choose a clarity rating from 1 to 5 before exporting.");
      return;
    }
    const blob = new Blob(
      [
        JSON.stringify(
          {
            ...buildPayload(),
            exportedAt: new Date().toISOString(),
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `shobai-feedback-${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Downloaded feedback JSON to your device.");
  };

  return (
    <section
      className="feedback-panel"
      aria-labelledby="clarity-feedback-title"
    >
      <div className="feedback-header">
        <div>
          <h3 id="clarity-feedback-title">{t("Was this experience clear?")}</h3>
          <p className="field-hint">
            {t("Optional feedback to help improve readability and accessibility.")}
          </p>
        </div>
        <button
          type="button"
          className="button button-secondary button-small"
          aria-expanded={open}
          aria-controls="clarity-feedback-form"
          onClick={() => setOpen((current) => !current)}
        >
          {open ? t("Hide feedback form") : t("Rate clarity")}
        </button>
      </div>

      {open ? (
        <form
          id="clarity-feedback-form"
          className="feedback-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <fieldset className="form-group">
            <legend>{t("Clarity rating (1 to 5)")}</legend>
            <div className="rating-row">
              {RATING_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`rating-pill${rating === option.value ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="clarity-rating"
                    value={option.value}
                    checked={rating === option.value}
                    onChange={() => {
                      setRating(option.value);
                      if (status === "error") setStatus("idle");
                    }}
                  />
                  <span>{t(option.label)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="feedback-category">{t("Area")}</label>
              <select
                id="feedback-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as FeedbackCategory)
                }
              >
                {CATEGORY_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="feedback-comment">
              {t("Short note (optional, max {count} characters)").replace(
                "{count}",
                String(FEEDBACK_LIMITS.maxCommentChars),
              )}
            </label>
            <textarea
              id="feedback-comment"
              rows={3}
              maxLength={FEEDBACK_LIMITS.maxCommentChars}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={t(
                "What worked well or felt confusing? Do not include personal details or document text.",
              )}
            />
            <p className="field-hint">
              {comment.length} / {FEEDBACK_LIMITS.maxCommentChars}{" "}
              {t("characters")}
            </p>
          </div>

          <p className="field-hint">
            {t(
              "Privacy: your rating, area, optional note, and view metadata (mode, language, status) are sent. Submitted document text is never included. A note is free text, so do not include names, contact details, or other personal information.",
            )}
          </p>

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

          <p className="status-region" role="status" aria-live="polite">
            {statusMessage}
          </p>
        </form>
      ) : null}
    </section>
  );
}
