"use client";

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { ExtractionResult } from "@/components/reader/extraction-result";
import { usePreferences } from "@/components/preferences-provider";
import {
  ACCEPTED_FILE_ATTRIBUTE,
  INPUT_LIMITS,
  SUPPORTED_FILE_TYPES,
} from "@/lib/config";
import type { AiCapability, AiStatusSuccess } from "@/types/ai";
import type { ExtractResponse } from "@/types/api";
import type { ProcessedDocument } from "@/types/content";
import type { ContentLanguage } from "@/types/preferences";

type Status = "idle" | "loading" | "success" | "error";
type InputMode = "text" | "file";
type AiStatus = "checking" | "configured" | "not_configured" | "error";

const SAMPLE_PASSAGES: Record<
  ContentLanguage,
  { label: string; title: string; text: string }
> = {
  en: {
    label: "Try English sample",
    title: "Prescription & Clinic Note",
    text: "Clinic Instructions\n\nTake 1 tablet (500 mg) after breakfast and 1 tablet after dinner for 5 days. Drink at least 8 glasses of water daily.\n\nWhen to return\n\nContact the clinic within 48 hours if fever rises above 101°F or rash appears.",
  },
  bn: {
    label: "Try Bangla sample",
    title: "স্বাস্থ্য ও সেবা নির্দেশিকা",
    text: "সাধারণ নির্দেশনা\n\nপ্রতিদিন সকালে ও রাতে খাবারের পর ১টি করে ট্যাবলেট ৫ দিন সেবন করুন। দিনে অন্তত ৮ গ্লাস পরিষ্কার পানি পান করুন।\n\nজরুরি সতর্কতা\n\nজ্বর ১০১ ডিগ্রির বেশি হলে বা অস্বস্তি বাড়লে ৪৮ ঘণ্টার মধ্যে নিকটস্থ স্বাস্থ্যকেন্দ্রে যোগাযোগ করুন।",
  },
};

type FormError = {
  title: string;
  message: string;
  requestId?: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReaderClient() {
  const { preferences, hydrated, t } = usePreferences();
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<ContentLanguage>(
    preferences.language,
  );
  const [title, setTitle] = useState("");
  const [adapt, setAdapt] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiStatus>("checking");
  const [aiCapability, setAiCapability] = useState<AiCapability | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [document, setDocument] = useState<ProcessedDocument | null>(null);
  const [formError, setFormError] = useState<FormError | null>(null);

  const languageTouched = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const inputHeadingRef = useRef<HTMLHeadingElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (hydrated && !languageTouched.current) {
      setLanguage(preferences.language);
    }
  }, [hydrated, preferences.language]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetch("/api/ai", {
      signal: controller.signal,
      cache: "no-store",
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("AI status unavailable.");
        return (await response.json()) as AiStatusSuccess;
      })
      .then((payload) => {
        if (!active) return;
        const capability = payload.ai ?? { configured: false };
        setAiCapability(capability);
        setAiStatus(capability.configured ? "configured" : "not_configured");
        if (!capability.configured) setAdapt(false);
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setAiStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (status === "error") errorRef.current?.focus();
  }, [status, formError]);

  const showError = (error: FormError) => {
    setFormError(error);
    setStatus("error");
  };

  const validate = (): FormError | null => {
    if (inputMode === "text") {
      const trimmed = text.trim();
      if (!trimmed) {
        return {
          title: t("No text to extract"),
          message: t("Enter or paste some text before extracting."),
        };
      }
      if (trimmed.length > INPUT_LIMITS.maxTextChars) {
        return {
          title: t("Text is too long"),
          message: `The text is longer than the ${INPUT_LIMITS.maxTextChars.toLocaleString(
            "en-US",
          )}-character limit. Shorten it, or split it into smaller parts.`,
        };
      }
      return null;
    }

    if (!file) {
      return {
        title: t("No file selected"),
        message: t("Choose a PDF, PNG, or JPEG file first."),
      };
    }
    if (file.size === 0) {
      return {
        title: t("The file is empty"),
        message: t("Choose a file that contains text, then try again."),
      };
    }
    if (file.size > INPUT_LIMITS.maxFileBytes) {
      return {
        title: t("File is too large"),
        message: `The file is larger than the ${formatBytes(
          INPUT_LIMITS.maxFileBytes,
        )} limit. Choose a smaller file, or paste the important text instead.`,
      };
    }

    const dotIndex = file.name.lastIndexOf(".");
    const extension = dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : "";
    if (!SUPPORTED_FILE_TYPES.some((type) => type.extension === extension)) {
      return {
        title: t("Unsupported file type"),
        message: t("Use a text-layer PDF, PNG, or JPEG file."),
      };
    }

    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setDocument(null);

    const validationError = validate();
    if (validationError) {
      showError(validationError);
      return;
    }

    setStatus("loading");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45_000);

    try {
      let response: Response;
      if (inputMode === "text") {
        response = await fetch("/api/extract", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            kind: "text",
            text: text.trim(),
            language,
            title: title.trim() || undefined,
            adapt,
          }),
          signal: controller.signal,
        });
      } else {
        const formData = new FormData();
        if (file) formData.set("file", file);
        formData.set("language", language);
        if (title.trim()) formData.set("title", title.trim());
        formData.set("adapt", String(adapt));
        response = await fetch("/api/extract", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
      }

      const payload = (await response
        .json()
        .catch(() => null)) as ExtractResponse | null;

      if (!response.ok || !payload || payload.ok !== true) {
        const serverError = payload && payload.ok === false ? payload.error : null;
        showError({
          title: serverError?.message ?? "The server returned an unexpected response.",
          message:
            serverError?.nextStep ??
            "Try again. If the problem continues, paste the text instead.",
          requestId: payload?.requestId,
        });
        return;
      }

      setDocument(payload.document);
      setStatus("success");
    } catch (error) {
      const aborted = error instanceof DOMException && error.name === "AbortError";
      showError({
        title: aborted
          ? t("The request timed out")
          : t("The request could not reach the server"),
        message: aborted
          ? "Processing took longer than 45 seconds. Try a smaller file or a shorter passage."
          : "Check your connection and try again.",
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  const handleReset = () => {
    setDocument(null);
    setFormError(null);
    setStatus("idle");
    setText("");
    setFile(null);
    setTitle("");
    setAdapt(false);
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    window.requestAnimationFrame(() => inputHeadingRef.current?.focus());
  };

  const applySample = (sampleLang: ContentLanguage) => {
    const sample = SAMPLE_PASSAGES[sampleLang];
    languageTouched.current = true;
    setLanguage(sampleLang);
    setInputMode("text");
    setText(sample.text);
    setTitle(sample.title);
    setFormError(null);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const dropped = event.dataTransfer.files?.[0];
    if (!dropped) return;
    setFile(dropped);
    setFormError(null);
    if (fileInputRef.current) {
      const transfer = new DataTransfer();
      transfer.items.add(dropped);
      fileInputRef.current.files = transfer.files;
    }
  };

  const aiControlsDisabled =
    aiStatus === "checking" || aiStatus === "not_configured";
  const aiStatusMessage =
    aiStatus === "checking"
      ? t("Checking whether AI adaptation is available…")
      : aiStatus === "configured"
        ? t(
            "AI adaptation is available from {provider}. Extracted text is sent only if you enable it.",
          ).replace(
            "{provider}",
            aiCapability?.provider ?? "the configured provider",
          )
        : aiStatus === "not_configured"
          ? t(
              "AI adaptation is not available because this deployment has no AI provider configured. Source-only views remain available.",
            )
          : t(
              "AI availability could not be checked. You can still extract source-only; if AI is unavailable, the server will report that after you opt in.",
            );

  return (
    <div className="reader-layout">
      <section className="reader-panel" aria-labelledby="input-title">
        <h2 id="input-title" ref={inputHeadingRef} tabIndex={-1}>
          {t("Provide content")}
        </h2>
        <p className="field-hint">
          {t(
            "Paste text or choose a supported file. Extraction happens on the server; nothing is saved after the response.",
          )}
        </p>

        {preferences.keyboardFirst ? (
          <aside className="notice keyboard-tips" aria-labelledby="keyboard-tips-title">
            <h3 id="keyboard-tips-title">{t("Keyboard tips")}</h3>
            <ul>
              <li>{t("Tab moves between controls; Shift+Tab moves backward.")}</li>
              <li>
                {t("Use arrow keys inside a radio group to change the selection.")}
              </li>
              <li>
                {t("Results appear below the form after extraction finishes.")}
              </li>
            </ul>
          </aside>
        ) : null}

        <form
          className="reader-form"
          onSubmit={handleSubmit}
          aria-busy={status === "loading"}
          noValidate
        >
          <fieldset className="form-group">
            <legend>{t("Input method")}</legend>
            <div className="choice-row">
              <label className="choice">
                <input
                  type="radio"
                  name="input-mode"
                  value="text"
                  checked={inputMode === "text"}
                  onChange={() => {
                    setInputMode("text");
                    setFormError(null);
                  }}
                />
                <span>{t("Paste text")}</span>
              </label>
              <label className="choice">
                <input
                  type="radio"
                  name="input-mode"
                  value="file"
                  checked={inputMode === "file"}
                  onChange={() => {
                    setInputMode("file");
                    setFormError(null);
                  }}
                />
                <span>{t("Upload a file")}</span>
              </label>
            </div>
          </fieldset>

          {inputMode === "text" ? (
            <div className="form-group">
              <div className="label-row">
                <label htmlFor="source-text">{t("Source text")}</label>
                <div
                  className="sample-chips"
                  role="group"
                  aria-label={t("Sample texts")}
                >
                  {(["en", "bn"] as const).map((sampleLang) => (
                    <button
                      key={sampleLang}
                      type="button"
                      className="button button-secondary button-small sample-chip"
                      onClick={() => applySample(sampleLang)}
                    >
                      {t(SAMPLE_PASSAGES[sampleLang].label)}
                    </button>
                  ))}
                </div>
              </div>
              <p className="field-hint" id="source-text-hint">
                {t(
                  "Bangla or English, up to {count} characters. Headings separated by blank lines are detected.",
                ).replace(
                  "{count}",
                  INPUT_LIMITS.maxTextChars.toLocaleString("en-US"),
                )}
              </p>
              <textarea
                id="source-text"
                name="text"
                rows={10}
                value={text}
                onChange={(event) => setText(event.target.value)}
                aria-describedby="source-text-hint source-text-count"
              />
              <p
                className={`field-hint${text.length > INPUT_LIMITS.maxTextChars ? " over-limit" : ""}`}
                id="source-text-count"
              >
                {text.length.toLocaleString("en-US")} /{" "}
                {INPUT_LIMITS.maxTextChars.toLocaleString("en-US")}{" "}
                {t("characters")}
              </p>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="source-file">{t("Source file")}</label>
              <p className="field-hint" id="source-file-hint">
                {t(
                  "Text-layer PDF up to {pages} pages, or PNG/JPEG up to {size}. Scanned PDF pages are OCR'd for up to {ocr} pages; images are read by machine OCR. Check the extracted text against the original.",
                )
                  .replace("{pages}", String(INPUT_LIMITS.maxPdfPages))
                  .replace("{size}", formatBytes(INPUT_LIMITS.maxFileBytes))
                  .replace("{ocr}", String(INPUT_LIMITS.maxOcrPages))}
              </p>
              <div
                className={`file-dropzone${dragOver ? " is-dragover" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <p className="dropzone-title">
                  {t(
                    "Drag and drop a PDF, PNG, or JPEG here, or browse from your device",
                  )}
                </p>
                <input
                  id="source-file"
                  name="file"
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_ATTRIBUTE}
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  aria-describedby="source-file-hint"
                />
                {file ? (
                  <div className="selected-file-bar">
                    <p className="file-meta">
                      {t("Selected: {name} ({size})")
                        .replace("{name}", file.name)
                        .replace("{size}", formatBytes(file.size))}
                    </p>
                    <button
                      type="button"
                      className="button button-secondary button-small"
                      onClick={() => {
                        setFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                    >
                      {t("Remove file")}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="content-language">{t("Content language")}</label>
              <select
                id="content-language"
                name="language"
                value={language}
                onChange={(event) => {
                  languageTouched.current = true;
                  setLanguage(event.target.value as ContentLanguage);
                }}
              >
                <option value="bn">বাংলা (Bangla)</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="document-title">{t("Title (optional)")}</label>
              <input
                id="document-title"
                name="title"
                type="text"
                value={title}
                maxLength={INPUT_LIMITS.maxTitleChars}
                autoComplete="off"
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
          </div>

          <label className="choice choice-block">
            <input
              type="checkbox"
              checked={adapt}
              disabled={aiControlsDisabled}
              aria-describedby="ai-availability"
              onChange={(event) => setAdapt(event.target.checked)}
            />
            <span>
              <strong>{t("Generate AI adaptations")}</strong>
              <span className="choice-description">
                {t(
                  "If an AI provider is configured, extracted text is sent to that server-side provider to create simplified text, key points, and definitions. Leave this off for source-only views.",
                )}
              </span>
            </span>
          </label>
          <p
            className={`field-hint ai-availability ai-availability-${aiStatus}`}
            id="ai-availability"
            role="status"
            aria-live="polite"
          >
            {aiStatusMessage}
          </p>

          <p className="privacy-note">
            {t(
              "Privacy: extraction happens in memory for this request and is not stored by Shobai. If you enable AI adaptations, the extracted text is sent to the configured provider, whose retention and processing terms apply. Do not upload sensitive documents. No account is required.",
            )}
          </p>

          <div className="form-actions">
            <button
              type="submit"
              className="button button-primary"
              disabled={status === "loading"}
            >
              {status === "loading" ? t("Extracting…") : t("Extract source text")}
            </button>
          </div>
          <p className="field-hint">
            {t(
              "You will see the extracted source, its references, and any warnings. AI-generated adaptations are optional and only run when a provider is configured and you enable them.",
            )}
          </p>
        </form>

        <div className="status-region" role="status" aria-live="polite">
          {status === "loading" ? (
            <div className="loading-banner">
              <span className="loading-dot" aria-hidden="true" />
              <span>
                {t(
                  "Extracting source text. This can take a few seconds for a file, and longer if AI adaptation is enabled.",
                )}
              </span>
            </div>
          ) : status === "success" ? (
            t("Extraction complete. The extracted source is shown below.")
          ) : (
            ""
          )}
        </div>

        {formError ? (
          <div
            className="error-summary"
            role="alert"
            tabIndex={-1}
            ref={errorRef}
          >
            <strong>{formError.title}</strong>
            <p>{formError.message}</p>
            {formError.requestId ? (
              <p className="field-hint">Request ID: {formError.requestId}</p>
            ) : null}
          </div>
        ) : null}
      </section>

      {document && status === "success" ? (
        <ExtractionResult document={document} onReset={handleReset} />
      ) : null}
    </div>
  );
}
