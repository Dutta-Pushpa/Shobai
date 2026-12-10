"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { sendFeedback } from "@/components/feedback/clarity-feedback";
import { usePreferences } from "@/components/preferences-provider";
import {
  loadSurveyState,
  recordUse,
  saveSurveyState,
  shouldShowSurvey,
  type SurveyState,
} from "@/lib/feedback/survey";
import { FEEDBACK_LIMITS, type FeedbackContext } from "@/lib/validation/feedback";

/**
 * Two-question experience survey shown inline (never as a modal) once, after
 * the third completed use. Mounting this component counts one use.
 */
export function SurveyPrompt({ context }: { context: FeedbackContext }) {
  const { t } = usePreferences();
  const id = useId();
  const [state, setState] = useState<SurveyState | null>(null);
  const [ease, setEase] = useState<number | null>(null);
  const [blocker, setBlocker] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const next = recordUse(loadSurveyState());
    saveSurveyState(next);
    // Reading localStorage must wait for mount to avoid a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
  }, []);

  if (!state || (!shouldShowSurvey(state) && !message)) return null;

  const finish = (status: SurveyState["status"]) => {
    const next = { ...state, status };
    saveSurveyState(next);
    setState(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ease) {
      setMessage(t("Choose how easy Shobai was to use."));
      return;
    }
    await sendFeedback({
      kind: "survey",
      rating: ease,
      category: "general",
      comment: blocker.trim() || undefined,
      context,
    });
    // The survey closes either way; we never ask twice.
    setMessage(t("Thank you for answering."));
    finish("answered");
  };

  if (message && state.status !== "pending") {
    return (
      <p className="notice notice-success" role="status">
        {message}
      </p>
    );
  }

  return (
    <section className="survey-prompt notice" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>{t("Two quick questions?")}</h3>
      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="form-group">
          <legend>{t("How easy was Shobai to use?")}</legend>
          <div className="rating-row">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className={`rating-pill${ease === value ? " is-selected" : ""}`}
              >
                <input
                  type="radio"
                  name={`${id}-ease`}
                  value={value}
                  checked={ease === value}
                  onChange={() => setEase(value)}
                />
                <span>
                  {value}
                  {value === 1 ? ` — ${t("Very hard")}` : value === 5 ? ` — ${t("Very easy")}` : ""}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="form-group">
          <label htmlFor={`${id}-blocker`}>
            {t("What almost stopped you? (optional)")}
          </label>
          <textarea
            id={`${id}-blocker`}
            rows={2}
            maxLength={FEEDBACK_LIMITS.maxCommentChars}
            value={blocker}
            onChange={(event) => setBlocker(event.target.value)}
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="button button-primary button-small">
            {t("Send answers")}
          </button>
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => finish("dismissed")}
          >
            {t("Don't ask again")}
          </button>
        </div>
        {message ? (
          <p className="status-region" role="status">
            {message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
