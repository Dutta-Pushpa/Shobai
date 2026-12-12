"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { ExtractionResult } from "@/components/reader/extraction-result";
import { usePreferences } from "@/components/preferences-provider";
import { AudioRecorder } from "@/components/reader/audio-recorder";
import { pastedFile } from "@/lib/browser/capabilities";
import { FirstRunGuide } from "@/components/reader/first-run-guide";
import { Disclosure } from "@/components/ui/disclosure";
import { Icon, type IconName } from "@/components/ui/icons";
import {
  ACCEPTED_FILE_ATTRIBUTE,
  INPUT_LIMITS,
  SUPPORTED_FILE_TYPES,
} from "@/lib/config";
import type { AiCapability, AiStatusSuccess } from "@/types/ai";
import type { ExtractResponse } from "@/types/api";
import type { ProcessedDocument } from "@/types/content";
import type { ContentLanguage } from "@/types/preferences";
import {
  getBrowserWhisperProvider,
  supportsBrowserLanguage,
} from "@/lib/stt/browser-whisper";
import { STT_LIMITS } from "@/lib/config";
import {
  downloadText,
  safeFilename,
  transcriptToSrt,
  transcriptToVtt,
} from "@/lib/export";
import type { TranscriptionCapability, TranscriptionResult } from "@/types/speech";
import type { VisionCapability, VisionDescription } from "@/types/vision";

type Status = "idle" | "loading" | "success" | "error";
type InputMode = "text" | "file" | "audio";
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

/** Flattens the structured vision output into IR image-description text. */
function visionDescriptionText(description: VisionDescription): string {
  const parts = [description.summary, ...description.details];
  for (const equation of description.equations) {
    parts.push(`${equation.expression}: ${equation.spoken}`);
  }
  if (description.labels.length > 0) {
    parts.push(description.labels.join(", "));
  }
  return parts.filter(Boolean).join(" ");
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
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [transcriptionCapability, setTranscriptionCapability] =
    useState<TranscriptionCapability | null>(null);
  const [transcriptionCapabilityReady, setTranscriptionCapabilityReady] =
    useState(false);
  const [transcriptionResult, setTranscriptionResult] =
    useState<TranscriptionResult | null>(null);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(
    null,
  );
  const [transcriptionLoading, setTranscriptionLoading] = useState(false);
  const [groqConsentGiven, setGroqConsentGiven] = useState(false);
  const [visionCapability, setVisionCapability] = useState<VisionCapability | null>(
    null,
  );
  const [visionDescription, setVisionDescription] =
    useState<VisionDescription | null>(null);
  const [describingImage, setDescribingImage] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);

  const languageTouched = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const inputHeadingRef = useRef<HTMLHeadingElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [editedTranscript, setEditedTranscript] = useState("");
  const [inputExpanded, setInputExpanded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const requestRef = useRef<AbortController | null>(null);
  const visionRequestRef = useRef<AbortController | null>(null);
  const cancelledRef = useRef(false);
  const transcribeTokenRef = useRef(0);
  const mountedRef = useRef(true);
  const busy = status === "loading" || transcriptionLoading;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestRef.current?.abort();
      visionRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    const interval = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => {
      window.clearInterval(interval);
      setElapsed(0);
    };
  }, [busy]);

  const cancelRequest = () => {
    cancelledRef.current = true;
    transcribeTokenRef.current += 1;
    requestRef.current?.abort();
    setTranscriptionLoading(false);
  };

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
    const controller = new AbortController();
    let active = true;

    fetch("/api/transcribe", {
      signal: controller.signal,
      cache: "no-store",
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Transcription status unavailable.");
        return (await response.json()) as {
          ok: true;
          transcription: TranscriptionCapability;
        };
      })
      .then((payload) => {
        if (!active) return;
        setTranscriptionCapability(payload.transcription);
        setTranscriptionCapabilityReady(true);
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setTranscriptionCapability(null);
        setTranscriptionCapabilityReady(true);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetch("/api/describe-image", {
      signal: controller.signal,
      cache: "no-store",
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Vision status unavailable.");
        return (await response.json()) as {
          ok: true;
          vision: VisionCapability;
        };
      })
      .then((payload) => {
        if (!active) return;
        setVisionCapability(payload.vision ?? { configured: false });
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setVisionCapability({ configured: false });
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
          message: t(
            "The text is longer than the {count}-character limit. Shorten it, or split it into smaller parts.",
          ).replace("{count}", INPUT_LIMITS.maxTextChars.toLocaleString("en-US")),
        };
      }
      return null;
    }

    if (inputMode === "audio") {
      if (!audioFile) {
        return {
          title: t("No audio selected"),
          message: t("Choose an audio file before transcribing."),
        };
      }
      if (audioFile.size > STT_LIMITS.maxFileBytes) {
        return {
          title: t("Audio file is too large"),
          message: t("Choose an audio file under 25 MB and 10 minutes, or paste the text instead."),
        };
      }
      if (!transcriptionCapabilityReady) {
        return {
          title: t("Checking transcription availability"),
          message: t(
            "Checking transcription availability. Please wait a moment.",
          ),
        };
      }
      if (transcriptionCapability?.configured && !groqConsentGiven) {
        return {
          title: t("Consent needed"),
          message: t(
            "Tick the box to confirm you agree to send this audio to Groq for transcription.",
          ),
        };
      }
      if (
        transcriptionCapability &&
        !transcriptionCapability.configured &&
        transcriptionCapability.fallback === "none"
      ) {
        return {
          title: t("Transcription is not available"),
          message: t(
            "This deployment has no audio transcription. Paste the text, or upload a PDF or image instead.",
          ),
        };
      }
      if (!transcriptionCapability?.configured && !supportsBrowserLanguage(language)) {
        return {
          title: t("Bangla transcription is not available"),
          message: t(
            "This deployment has no server transcription, and on-device transcription only supports English. Paste the text, or upload a PDF or image instead.",
          ),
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
        message: t(
          "The file is larger than the {size} limit. Choose a smaller file, or paste the important text instead.",
        ).replace("{size}", formatBytes(INPUT_LIMITS.maxFileBytes)),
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
    setTranscriptionResult(null);
    setTranscriptionError(null);
    setVisionDescription(null);
    setVisionError(null);
    visionRequestRef.current?.abort();
    visionRequestRef.current = null;
    setDescribingImage(false);

    const validationError = validate();
    if (validationError) {
      showError(validationError);
      return;
    }

    if (inputMode === "audio") {
      await handleTranscribeAudio();
      return;
    }

    setStatus("loading");
    const controller = new AbortController();
    requestRef.current = controller;
    cancelledRef.current = false;
    // AI adaptation runs after extraction, so allow it the extra time.
    const timer = window.setTimeout(() => controller.abort(), adapt ? 65_000 : 45_000);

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
            readingLevel: adapt ? preferences.readingLevel : undefined,
          }),
          signal: controller.signal,
        });
      } else {
        const formData = new FormData();
        if (file) formData.set("file", file);
        formData.set("language", language);
        if (title.trim()) formData.set("title", title.trim());
        formData.set("adapt", String(adapt));
        if (adapt) formData.set("readingLevel", preferences.readingLevel);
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
          title: serverError?.message ?? t("The server returned an unexpected response."),
          message:
            serverError?.nextStep ??
            t("Try again. If the problem continues, paste the text instead."),
          requestId: payload?.requestId,
        });
        return;
      }

      setDocument(payload.document);
      setInputExpanded(false);
      setStatus("success");
    } catch (error) {
      const aborted = error instanceof DOMException && error.name === "AbortError";
      if (aborted && cancelledRef.current) {
        setStatus("idle");
        return;
      }
      showError({
        title: aborted
          ? t("The request timed out")
          : t("The request could not reach the server"),
        message: aborted
          ? adapt
            ? t("Processing with AI adaptation took longer than a minute. Try a shorter passage, or turn off AI adaptation.")
            : t("Processing took longer than 45 seconds. Try a smaller file or a shorter passage.")
          : t("Check your connection and try again."),
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  async function handleTranscribeAudio(): Promise<void> {
    if (!audioFile) return;
    const token = ++transcribeTokenRef.current;
    setTranscriptionLoading(true);
    setTranscriptionError(null);
    setTranscriptionResult(null);

    const formData = new FormData();
    formData.set("file", audioFile);
    formData.set("language", language);

    let serverResult: TranscriptionResult | null = null;
    let serverMessage: string | null = null;

    if (transcriptionCapability?.configured) {
      const controller = new AbortController();
      requestRef.current = controller;
      cancelledRef.current = false;
      const timer = window.setTimeout(() => controller.abort(), 60_000);
      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        const payload = (await response.json().catch(() => null)) as
          | { ok: true; result: TranscriptionResult }
          | { ok: false; error?: { message?: string; nextStep?: string } }
          | null;
        if (response.ok && payload?.ok === true) {
          serverResult = payload.result;
        } else if (payload && payload.ok === false) {
          serverMessage = [payload.error?.message, payload.error?.nextStep]
            .filter(Boolean)
            .join(" ");
        }
      } catch {
        if (cancelledRef.current) {
          setTranscriptionLoading(false);
          return;
        }
        serverMessage = t("The transcription server could not be reached.");
      } finally {
        window.clearTimeout(timer);
      }
    }

    if (serverResult) {
      setTranscriptionResult(serverResult);
      setEditedTranscript(serverResult.text);
      setTranscriptionLoading(false);
      return;
    }

    if (transcriptionCapability?.fallback === "none") {
      setTranscriptionError(
        serverMessage || t("Transcription failed. Try pasting the text instead."),
      );
      setTranscriptionLoading(false);
      return;
    }

    if (!supportsBrowserLanguage(language)) {
      setTranscriptionError(
        [
          serverMessage,
          t(
            "On-device transcription only supports English, so there is no Bangla fallback. Paste the text, or upload a PDF or image instead.",
          ),
        ]
          .filter(Boolean)
          .join(" "),
      );
      setTranscriptionLoading(false);
      return;
    }

    try {
      const result = await getBrowserWhisperProvider().transcribe({
        audio: audioFile,
        duration: 0,
        language,
      });
      if (!mountedRef.current || transcribeTokenRef.current !== token) return;
      setTranscriptionResult(result);
      setEditedTranscript(result.text);
    } catch (error) {
      if (!mountedRef.current || transcribeTokenRef.current !== token) return;
      setTranscriptionError(
        [
          serverMessage,
          error instanceof Error && error.message
            ? error.message
            : t("Transcription failed. Try pasting the text instead."),
        ]
          .filter(Boolean)
          .join(" "),
      );
    } finally {
      if (mountedRef.current && transcribeTokenRef.current === token) {
        setTranscriptionLoading(false);
      }
    }
  }

  const applyTranscriptAsSource = () => {
    setText(editedTranscript.trim().slice(0, INPUT_LIMITS.maxTextChars));
    setInputMode("text");
    setTranscriptionResult(null);
    setFormError(null);
    window.requestAnimationFrame(() =>
      window.document.getElementById("source-text")?.focus(),
    );
  };

  const handleDescribeImage = async () => {
    if (!file || !document || document.source.kind !== "image") return;
    const documentId = document.id;
    const controller = new AbortController();
    visionRequestRef.current?.abort();
    visionRequestRef.current = controller;
    setDescribingImage(true);
    setVisionError(null);

    const formData = new FormData();
    formData.set("file", file);
    formData.set("language", document.language === "bn" ? "bn" : "en");
    if (document.title) formData.set("context", document.title);

    try {
      const response = await fetch("/api/describe-image", {
        method: "POST",
        signal: controller.signal,
        body: formData,
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            ok: true;
            description: VisionDescription;
            model?: string;
          }
        | {
            ok: false;
            error?: { message?: string; nextStep?: string };
          }
        | null;

      if (controller.signal.aborted) return;

      if (!response.ok || !payload || payload.ok !== true) {
        const serverError = payload && payload.ok === false ? payload.error : null;
        setVisionError(
          [serverError?.message, serverError?.nextStep]
            .filter(Boolean)
            .join(" ") || t("The image could not be described. The extracted text is still available."),
        );
        return;
      }

      const description = payload.description;
      setVisionDescription(description);
      setDocument((current) => {
        if (!current || current.id !== documentId || current.sections.length === 0) {
          return current;
        }
        const text = visionDescriptionText(description);
        const note =
          description.uncertainties.length > 0
            ? `AI-generated description. Uncertain: ${description.uncertainties.join(" ")}`
            : "AI-generated description. Check it against the image.";
        return {
          ...current,
          sections: current.sections.map((section, index) =>
            index === 0
              ? {
                  ...section,
                  imageDescriptions: [
                    ...section.imageDescriptions,
                    {
                      description: text,
                      confidenceNote: note,
                      sourceRef: "image:1",
                    },
                  ],
                }
              : section,
          ),
          report: {
            ...current.report,
            generatedOutputs: Array.from(
              new Set([...current.report.generatedOutputs, "AI image description"]),
            ),
            warnings: Array.from(
              new Set([
                ...current.report.warnings,
                "An AI-generated image description was added. It is not source text; check it against the image.",
              ]),
            ),
          },
        };
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      setVisionError(
        t("The image description request could not reach the server. Try again."),
      );
      void error;
    } finally {
      if (visionRequestRef.current === controller) {
        visionRequestRef.current = null;
        setDescribingImage(false);
      }
    }
  };

  const handleReset = () => {
    setDocument(null);
    setFormError(null);
    setStatus("idle");
    setText("");
    setFile(null);
    setAudioFile(null);
    setTranscriptionResult(null);
    setTranscriptionError(null);
    setTranscriptionLoading(false);
    setGroqConsentGiven(false);
    setEditedTranscript("");
    setVisionDescription(null);
    setVisionError(null);
    setDescribingImage(false);
    visionRequestRef.current?.abort();
    visionRequestRef.current = null;
    if (audioInputRef.current) audioInputRef.current.value = "";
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

  // A pasted screenshot, photo, or PDF switches to file input and selects it.
  // Pasted text keeps its normal behaviour in the text box.
  const handlePaste = (event: ClipboardEvent<HTMLFormElement>) => {
    if (inputMode === "audio") return;
    const pasted = pastedFile(event.clipboardData);
    if (!pasted) return;
    event.preventDefault();
    setInputMode("file");
    setFile(pasted);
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

  // Stage text changes only a few times, so the live region stays calm.
  function loadingStage(): string {
    if (transcriptionLoading) {
      return elapsed < 5 ? "Uploading audio…" : "Transcribing audio. This can take a minute.";
    }
    if (inputMode === "text") {
      return adapt && elapsed >= 2 ? "Creating AI adaptations…" : "Reading your text…";
    }
    if (elapsed < 3) return "Uploading file…";
    if (elapsed < 8) return "Reading pages…";
    if (adapt && elapsed >= 20) return "Creating AI adaptations…";
    return "Running OCR on scanned pages. This is the slow part.";
  }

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
    <div
      className={`reader-layout${
        document && status === "success" && !inputExpanded ? " has-result" : ""
      }`}
    >
      {document && status === "success" ? (
        <div className="input-summary">
          <p>
            {t("Showing: {name}").replace(
              "{name}",
              document.title ?? document.source.filename ?? t("Untitled source"),
            )}
          </p>
          <button
            type="button"
            className="button button-secondary button-small"
            aria-expanded={inputExpanded}
            aria-controls="input-panel"
            onClick={() => setInputExpanded((value) => !value)}
          >
            {inputExpanded ? t("Hide input") : t("Change input")}
          </button>
        </div>
      ) : null}
      <section id="input-panel" className="reader-panel input-panel" aria-labelledby="input-title">
        <h2 id="input-title" ref={inputHeadingRef} tabIndex={-1}>
          {t("Provide content")}
        </h2>
        <p className="field-hint">
          {t(
            "Paste text or choose a supported file. Extraction happens on the server; nothing is saved after the response.",
          )}
        </p>

        <FirstRunGuide />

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
          onPaste={handlePaste}
          aria-busy={status === "loading"}
          noValidate
        >
          <fieldset className="form-group">
            <legend>
              <span className="step-badge" aria-hidden="true">1</span>{" "}
              {t("What do you have?")}
            </legend>
            <div className="segmented segmented-large">
              {(
                [
                  { value: "text", label: t("Paste text"), icon: "text" },
                  { value: "file", label: t("PDF or photo"), icon: "upload" },
                  { value: "audio", label: t("Audio"), icon: "mic" },
                ] as Array<{ value: InputMode; label: string; icon: IconName }>
              ).map((option) => (
                <label
                  key={option.value}
                  className={`segment${inputMode === option.value ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="input-mode"
                    value={option.value}
                    checked={inputMode === option.value}
                    onChange={() => {
                      setInputMode(option.value);
                      setFormError(null);
                    }}
                  />
                  <Icon name={option.icon} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <p className="form-step" aria-hidden="true">
            <span className="step-badge">2</span> {t("Add your content")}
          </p>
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
          ) : inputMode === "audio" ? (
            <div className="form-group">
              <label htmlFor="source-audio">{t("Audio file")}</label>
              <p className="field-hint" id="source-audio-hint">
                {t(
                  "MP3, WAV, M4A, OGG, WebM, FLAC, or AAC, up to 25 MB and 10 minutes. Machine transcripts can be wrong, especially for Bangla; check the text before using it.",
                )}
              </p>
              <input
                id="source-audio"
                name="audio"
                ref={audioInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.flac,.aac"
                onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
                aria-describedby="source-audio-hint transcription-availability"
              />
              <AudioRecorder
                disabled={transcriptionLoading}
                onRecorded={(recorded) => {
                  setAudioFile(recorded);
                  setFormError(null);
                  if (audioInputRef.current) audioInputRef.current.value = "";
                }}
              />
              {audioFile ? (
                <p className="file-meta">
                  {t("Selected: {name} ({size})")
                    .replace("{name}", audioFile.name)
                    .replace("{size}", formatBytes(audioFile.size))}
                </p>
              ) : null}
              <p className="field-hint" id="transcription-availability">
                {transcriptionCapability?.fallback === "none" &&
                !transcriptionCapability.configured
                  ? t("This deployment has no audio transcription. Paste the text, or upload a PDF or image instead.")
                  : transcriptionCapability?.configured
                  ? t(
                      "Server transcription is available (Groq). If it fails, English audio can be transcribed on your device instead.",
                    )
                  : t(
                      "Server transcription is not configured. English audio is transcribed on your device (experimental); Bangla audio is not supported on-device.",
                    )}
              </p>
              {transcriptionCapability?.configured ? (
                <label className="choice choice-block">
                  <input
                    type="checkbox"
                    checked={groqConsentGiven}
                    onChange={(event) => setGroqConsentGiven(event.target.checked)}
                  />
                  <span>
                    <strong>{t("Send this audio to Groq for transcription")}</strong>
                    <span className="choice-description">
                      {t(
                        "The audio leaves your device and is processed by Groq, a third party whose terms apply. Shobai does not store the audio or the transcript.",
                      )}
                    </span>
                  </span>
                </label>
              ) : null}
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
                  <span className="dropzone-subtitle">
                    {t("You can also paste a screenshot with Ctrl+V or ⌘V.")}
                  </span>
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
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  capture="environment"
                  hidden
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(event) => {
                    const photo = event.target.files?.[0] ?? null;
                    setFile(photo);
                    setFormError(null);
                  }}
                />
                <button
                  type="button"
                  className="button button-secondary button-small camera-button"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  {t("Take a photo")}
                </button>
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

          <p className="form-step" aria-hidden="true">
            <span className="step-badge">3</span> {t("Options")}
          </p>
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

          <Disclosure
            className="privacy-note"
            summary={
              <>
                <Icon name="privacy" size={18} />
                {t("Nothing is stored. No account needed. Privacy details")}
              </>
            }
          >
            <p>
              {t(
                "Privacy: extraction happens in memory for this request and is not stored by Shobai. If you enable AI adaptations, the extracted text is sent to the configured provider, whose retention and processing terms apply. Do not upload sensitive documents. No account is required.",
              )}
            </p>
          </Disclosure>

          <div className="form-actions">
            <button
              type="submit"
              className="button button-primary"
              disabled={status === "loading" || transcriptionLoading}
            >
              {inputMode === "audio"
                ? transcriptionLoading
                  ? t("Transcribing…")
                  : t("Transcribe audio")
                : status === "loading"
                  ? t("Extracting…")
                  : t("Extract source text")}
            </button>
          </div>
        </form>

        <div className="status-region" role="status" aria-live="polite">
          {busy ? (
            <div className="loading-banner">
              <span className="loading-dot" aria-hidden="true" />
              <span className="loading-stage">{t(loadingStage())}</span>
              <span className="loading-elapsed" aria-hidden="true">
                {elapsed}s
              </span>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={cancelRequest}
              >
                {t("Cancel")}
              </button>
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

        {transcriptionError ? (
          <div className="error-summary" role="alert">
            <strong>{t("Transcription did not complete")}</strong>
            <p>{transcriptionError}</p>
          </div>
        ) : null}
      </section>

      {transcriptionResult ? (
        <section className="reader-panel transcript-panel" aria-labelledby="transcript-title">
          <h2 id="transcript-title">{t("Machine transcript")}</h2>
          <p className="field-hint">
            {t("Made by {model} ({device}). Check it against the audio before relying on it.")
              .replace("{model}", transcriptionResult.model)
              .replace("{device}", transcriptionResult.device)}
          </p>
          <label htmlFor="transcript-edit">{t("Transcript (you can correct it)")}</label>
          <textarea
            id="transcript-edit"
            rows={8}
            value={editedTranscript}
            onChange={(event) => setEditedTranscript(event.target.value)}
          />
          {transcriptionResult.chunks.length > 0 ? (
            <details>
              <summary>{t("Timestamped segments")}</summary>
              <ol className="transcript-chunks">
                {transcriptionResult.chunks.map((chunk, index) => (
                  <li key={`${chunk.timestamp[0]}-${index}`}>
                    <span className="chunk-time">{chunk.timestamp[0].toFixed(1)}s</span>{" "}
                    {chunk.text}
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={!editedTranscript.trim()}
              onClick={applyTranscriptAsSource}
            >
              {t("Use transcript as source text")}
            </button>
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() =>
                downloadText(
                  safeFilename(audioFile?.name.replace(/\.[^.]+$/, ""), "txt"),
                  `${editedTranscript.trim()}\n`,
                  "text/plain",
                )
              }
            >
              {t("Download TXT")}
            </button>
            {transcriptionResult.chunks.length > 0 ? (
              <>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() =>
                    downloadText(
                      safeFilename(audioFile?.name.replace(/\.[^.]+$/, ""), "srt"),
                      transcriptToSrt(transcriptionResult.chunks),
                      "application/x-subrip",
                    )
                  }
                >
                  {t("Download SRT")}
                </button>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() =>
                    downloadText(
                      safeFilename(audioFile?.name.replace(/\.[^.]+$/, ""), "vtt"),
                      transcriptToVtt(transcriptionResult.chunks),
                      "text/vtt",
                    )
                  }
                >
                  {t("Download VTT")}
                </button>
              </>
            ) : null}
          </div>
        </section>
      ) : null}

      {document && status === "success" ? (
        <ExtractionResult
          document={document}
          onReset={handleReset}
          vision={{
            capability: visionCapability,
            description: visionDescription,
            describing: describingImage,
            error: visionError,
            onDescribe: () => void handleDescribeImage(),
          }}
        />
      ) : null}
    </div>
  );
}
