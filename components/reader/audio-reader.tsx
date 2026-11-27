"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LANGUAGE_LABELS } from "@/lib/config";
import type { ProcessedDocument } from "@/types/content";

type PlaybackState = "idle" | "playing" | "paused" | "ended" | "error";

function subscribeToSpeechSupport() {
  return () => undefined;
}

function getSpeechSupport(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function languagePrefix(language: ProcessedDocument["language"]): string {
  return language === "bn" ? "bn" : language === "en" ? "en" : "";
}

export function AudioReader({ document: processed }: { document: ProcessedDocument }) {
  const supported = useSyncExternalStore<boolean | null>(
    subscribeToSpeechSupport,
    getSpeechSupport,
    () => null,
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [playback, setPlayback] = useState<PlaybackState>("idle");
  const [activeSection, setActiveSection] = useState(0);
  const [message, setMessage] = useState("");
  const stoppedRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const prefix = languagePrefix(processed.language);
  const voice = useMemo(
    () =>
      voices.find((item) =>
        prefix ? item.lang.toLowerCase().startsWith(prefix) : true,
      ) ?? null,
    [voices, prefix],
  );

  useEffect(() => {
    if (!supported) return;

    const synth = window.speechSynthesis;
    const updateVoices = () => setVoices(synth.getVoices());
    const frame = window.requestAnimationFrame(updateVoices);
    synth.addEventListener("voiceschanged", updateVoices);

    return () => {
      window.cancelAnimationFrame(frame);
      synth.removeEventListener("voiceschanged", updateVoices);
      synth.cancel();
    };
  }, [supported]);

  const speakFrom = (index: number) => {
    if (!supported || !voice || index < 0 || index >= processed.sections.length) {
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();
    stoppedRef.current = false;
    setActiveSection(index);
    setMessage("");

    const utterance = new SpeechSynthesisUtterance(
      processed.sections[index].originalText,
    );
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.95;
    utterance.onend = () => {
      if (stoppedRef.current || utteranceRef.current !== utterance) return;
      const next = index + 1;
      if (next < processed.sections.length) {
        speakFrom(next);
      } else {
        setPlayback("ended");
      }
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      if (event.error === "canceled" || event.error === "interrupted") return;
      setPlayback("error");
      setMessage(
        "Speech playback failed. The transcript is still available below.",
      );
    };

    utteranceRef.current = utterance;
    synth.speak(utterance);
    setPlayback("playing");
  };

  const stop = () => {
    stoppedRef.current = true;
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setPlayback("idle");
    setActiveSection(0);
    setMessage("");
  };

  const pause = () => {
    window.speechSynthesis.pause();
    setPlayback("paused");
  };

  const resume = () => {
    window.speechSynthesis.resume();
    setPlayback("playing");
  };

  const statusText =
    playback === "playing"
      ? `Reading section ${activeSection + 1} aloud.`
      : playback === "paused"
        ? "Speech is paused."
        : playback === "ended"
          ? "Speech finished."
          : playback === "error"
            ? message
            : "Speech is ready. Playback starts only when you choose Play.";

  return (
    <div className="audio-reader">
      <p className="notice" role="note">
        <strong>Browser speech, not a validated Bangla voice.</strong> Playback
        uses the speech voice installed in this browser. Voice availability and
        pronunciation vary by device, and some voices may use a network service.
        No audio starts automatically. The transcript below is the extracted
        source.
      </p>

      {supported === false ? (
        <p className="notice" role="status">
          This browser does not support speech synthesis. Use the transcript or
          your screen reader instead.
        </p>
      ) : null}

      {supported && !voice ? (
        <p className="notice" role="status">
          No {LANGUAGE_LABELS[processed.language]} speech voice is installed in
          this browser. The transcript is still available. Server-side Bangla
          speech is not configured.
        </p>
      ) : null}

      {supported && voice ? (
        <>
          <div className="audio-controls" role="group" aria-label="Speech controls">
            <button
              type="button"
              className="button button-primary"
              onClick={() => speakFrom(0)}
              disabled={playback === "playing" || playback === "paused"}
            >
              Play
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={pause}
              disabled={playback !== "playing"}
            >
              Pause
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={resume}
              disabled={playback !== "paused"}
            >
              Resume
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={stop}
              disabled={playback !== "playing" && playback !== "paused"}
            >
              Stop
            </button>
          </div>
          <p className="field-hint">
            Voice: {voice.name} ({voice.lang}). Playing section{" "}
            {activeSection + 1} of {processed.sections.length}.
          </p>
        </>
      ) : null}

      <p className="status-region" role="status" aria-live="polite">
        {supported === null ? "Checking for speech support…" : statusText}
      </p>

      <section aria-labelledby="audio-transcript-title">
        <h3 id="audio-transcript-title">Transcript</h3>
        <div className="section-list">
          {processed.sections.map((section, index) => (
            <article
              className={`source-section${index === activeSection ? " is-current" : ""}`}
              key={section.id}
            >
              <div className="section-meta">
                <h4>{section.heading ?? `Section ${index + 1}`}</h4>
                {supported && voice ? (
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    onClick={() => speakFrom(index)}
                  >
                    Read from here
                  </button>
                ) : null}
              </div>
              <div className="source-text">{section.originalText}</div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
