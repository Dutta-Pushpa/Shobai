"use client";

import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/components/preferences-provider";
import { AudioRecorder } from "@/components/reader/audio-recorder";
import {
  captionLanguageCode,
  getSpeechRecognitionConstructor,
  supportsLiveCaptions,
  type CaptionLanguage,
} from "@/lib/captions/capability";
import { copyText } from "@/lib/browser/capabilities";
import { downloadText, safeFilename } from "@/lib/export";
import { getBrowserWhisperProvider, supportsBrowserLanguage } from "@/lib/stt/browser-whisper";
import type { TranscriptionCapability } from "@/types/speech";

export function CaptionBoard() {
  const { preferences, hydrated, t } = usePreferences();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<CaptionLanguage>(preferences.language);
  const languageTouched = useRef(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [transcriptionCapability, setTranscriptionCapability] =
    useState<TranscriptionCapability | null>(null);
  const [capabilityReady, setCapabilityReady] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const transcribeAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      transcribeAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (hydrated && !languageTouched.current) {
      setLanguage(preferences.language);
    }
  }, [hydrated, preferences.language]);

  useEffect(() => {
    // Feature detection must run after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(supportsLiveCaptions());
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/transcribe", {
      signal: controller.signal,
      cache: "no-store",
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("status unavailable");
        return (await response.json()) as {
          ok: true;
          transcription: TranscriptionCapability;
        };
      })
      .then((payload) => {
        setTranscriptionCapability(payload.transcription);
        setCapabilityReady(true);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setTranscriptionCapability(null);
        setCapabilityReady(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const start = () => {
    const Constructor = getSpeechRecognitionConstructor();
    if (!Constructor) {
      setError(t("This browser does not provide live speech recognition."));
      return;
    }
    recognitionRef.current?.abort();
    const recognition = new Constructor();
    recognition.lang = captionLanguageCode(language);
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setError(null);
    };
    recognition.onresult = (event) => {
      let finalChunk = "";
      let pending = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          finalChunk += result[0]?.transcript ?? "";
        } else {
          pending += result[0]?.transcript ?? "";
        }
      }
      if (finalChunk.trim()) {
        setFinalText((current) => `${current} ${finalChunk.trim()}`.trim());
      }
      setInterim(pending.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      const message =
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? t("Microphone permission was blocked. Allow microphone access and try again.")
          : event.error === "language-not-supported"
            ? t(
                "This browser does not support live recognition for the chosen language. Try English, or record and transcribe instead.",
              )
            : event.error === "network"
              ? t("Live recognition needs a network connection in this browser.")
              : t("Live recognition stopped because of a browser error.");
      setError(message);
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      setInterim("");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      setError(null);
    } catch {
      setError(t("Live recognition could not start. Try again or record instead."));
      setListening(false);
    }
  };

  const stop = () => {
    recognitionRef.current?.stop();
    setListening(false);
    setInterim("");
  };

  const transcribeRecording = async () => {
    if (!audioFile) return;
    if (!capabilityReady) {
      setRecordingError(t("Checking transcription availability. Please wait a moment."));
      return;
    }
    if (transcriptionCapability?.configured && !consent) {
      setRecordingError(t("Tick the consent box before sending audio to Groq."));
      return;
    }
    setTranscribing(true);
    setRecordingError(null);

    const formData = new FormData();
    formData.set("file", audioFile);
    formData.set("language", language);

    let text: string | null = null;
    let serverMessage: string | null = null;

    if (transcriptionCapability?.configured) {
      transcribeAbortRef.current?.abort();
      const controller = new AbortController();
      transcribeAbortRef.current = controller;
      const timer = window.setTimeout(() => controller.abort(), 60_000);
      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        const payload = (await response.json().catch(() => null)) as
          | { ok: true; result: { text: string } }
          | { ok: false; error?: { message?: string; nextStep?: string } }
          | null;
        if (response.ok && payload?.ok === true) {
          text = payload.result.text;
        } else if (payload && payload.ok === false) {
          serverMessage = [payload.error?.message, payload.error?.nextStep]
            .filter(Boolean)
            .join(" ");
        }
      } catch {
        if (!mountedRef.current) return;
        serverMessage = t("The transcription server could not be reached.");
      } finally {
        window.clearTimeout(timer);
      }
    }

    if (!mountedRef.current) return;

    if (!text && supportsBrowserLanguage(language)) {
      try {
        const result = await getBrowserWhisperProvider().transcribe({
          audio: audioFile,
          duration: 0,
          language,
        });
        text = result.text;
      } catch {
        // Keep the server message below.
      }
    }

    if (!mountedRef.current) return;

    if (text) {
      setFinalText((current) => `${current} ${text.trim()}`.trim());
      setRecordingError(null);
    } else {
      setRecordingError(
        serverMessage ||
          (language === "bn"
            ? t("Bangla transcription needs a configured Groq key. Live captions may work in Chrome if bn-BD is supported.")
            : t("Transcription failed. Try again or type the text.")),
      );
    }
    setTranscribing(false);
  };

  const copyTranscript = async () => {
    setCopyStatus(
      (await copyText(finalText))
        ? t("Caption transcript copied.")
        : t("Could not access the clipboard. Select the transcript instead."),
    );
  };

  return (
    <div className="caption-layout">
      <p className="notice" role="note">
        <strong>{t("Near-live, not certified real-time.")}</strong>{" "}
        {t(
          "Captions are produced by the browser's speech service and may use a network connection. Accuracy varies with accent, noise, and language support. Nothing is stored by Shobai. Captions are not a sign-language translation.",
        )}
      </p>

      <section className="reader-panel" aria-labelledby="captions-controls-title">
        <h2 id="captions-controls-title">{t("Live captions")}</h2>
        <p className="field-hint">
          {t(
            "Start captions, then speak near the microphone. Text appears as the browser recognises it; final phrases are kept.",
          )}
        </p>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="caption-language">{t("Spoken language")}</label>
            <select
              id="caption-language"
              value={language}
              disabled={listening}
              onChange={(event) => {
                languageTouched.current = true;
                setLanguage(event.target.value as CaptionLanguage);
              }}
            >
              <option value="bn">বাংলা (Bangla)</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="form-group caption-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={supported === false || listening}
              onClick={start}
            >
              {t("Start captions")}
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={!listening}
              onClick={stop}
            >
              {t("Stop")}
            </button>
          </div>
        </div>

        {supported === null ? (
          <p className="field-hint" role="status">
            {t("Checking whether this browser supports live captions…")}
          </p>
        ) : supported ? null : (
          <p className="notice" role="note">
            {t(
              "This browser has no Web Speech recognition. You can still record a phrase below and transcribe it after recording.",
            )}
          </p>
        )}

        {error ? (
          <div className="error-summary" role="alert">
            <strong>{t("Captions stopped")}</strong>
            <p>{error}</p>
          </div>
        ) : null}

        <div className="caption-transcript" aria-live="polite" aria-atomic="false">
          {finalText ? (
            <p lang={language === "bn" ? "bn" : "en"}>{finalText}</p>
          ) : (
            <p className="field-hint">
              {t("No captions yet. Choose Start captions and begin speaking.")}
            </p>
          )}
          {interim ? (
            <p className="caption-interim" lang={language === "bn" ? "bn" : "en"}>
              {interim}
            </p>
          ) : null}
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="button button-secondary button-small"
            disabled={!finalText}
            onClick={() => void copyTranscript()}
          >
            {t("Copy transcript")}
          </button>
          <button
            type="button"
            className="button button-secondary button-small"
            disabled={!finalText}
            onClick={() =>
              downloadText(
                safeFilename("shobai-captions", "txt"),
                `${finalText}\n`,
                "text/plain",
              )
            }
          >
            {t("Download transcript")}
          </button>
          <button
            type="button"
            className="button button-secondary button-small"
            disabled={!finalText && !interim}
            onClick={() => {
              setFinalText("");
              setInterim("");
              setCopyStatus("");
            }}
          >
            {t("Clear transcript")}
          </button>
        </div>
        {copyStatus ? (
          <p className="field-hint" role="status" aria-live="polite">
            {copyStatus}
          </p>
        ) : null}
      </section>

      <section className="reader-panel" aria-labelledby="captions-recording-title">
        <h2 id="captions-recording-title">{t("Record and transcribe")}</h2>
        <p className="field-hint">
          {t(
            "Use this when live captions are unavailable. Recording stops before transcription; audio is sent only when you choose Transcribe and consent.",
          )}
        </p>
        <AudioRecorder
          onRecorded={(recorded) => {
            setAudioFile(recorded);
            setRecordingError(null);
          }}
          disabled={transcribing}
        />
        {transcriptionCapability?.configured ? (
          <label className="choice choice-block">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>
              <strong>{t("Consent to send audio to Groq")}</strong>
              <span className="choice-description">
                {t(
                  "Audio is sent to Groq for transcription and is not stored by Shobai. Groq's terms apply. On-device English transcription needs no consent.",
                )}
              </span>
            </span>
          </label>
        ) : null}
        <div className="form-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={
              !audioFile ||
              transcribing ||
              Boolean(transcriptionCapability?.configured && !consent)
            }
            onClick={() => void transcribeRecording()}
          >
            {transcribing ? t("Transcribing…") : t("Transcribe recording")}
          </button>
        </div>
        {recordingError ? (
          <div className="error-summary" role="alert">
            <strong>{t("Transcription did not complete")}</strong>
            <p>{recordingError}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
