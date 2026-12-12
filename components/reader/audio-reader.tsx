"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePreferences } from "@/components/preferences-provider";
import { useScreenWakeLock } from "@/lib/browser/use-wake-lock";
import { LANGUAGE_LABELS, TTS_LIMITS } from "@/lib/config";
import { sectionSpeechText, splitSpeechText } from "@/lib/processing/speech";
import type { ContentSection, ProcessedDocument } from "@/types/content";
import type {
  SpeechCapability,
  SpeechLanguage,
  SpeechStatusSuccess,
} from "@/types/speech";

type PlaybackState = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

const SPEED_OPTIONS = [0.85, 1, 1.15, 1.3] as const;

function subscribeToSpeechSupport() {
  return () => undefined;
}

function getSpeechSupport(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function languagePrefix(language: ProcessedDocument["language"]): string {
  return language === "bn" ? "bn" : language === "en" ? "en" : "";
}

function speechLanguage(language: ProcessedDocument["language"]): SpeechLanguage {
  return language === "bn" ? "bn" : "en";
}

function Transcript({
  sections,
  activeSection,
  language,
  onRead,
}: {
  sections: ContentSection[];
  activeSection: number;
  language: ProcessedDocument["language"];
  onRead?: (index: number) => void;
}) {
  const { t } = usePreferences();
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const firstRun = useRef(true);

  // Keep the section being read in view, without animation when the user
  // prefers reduced motion. Skip the initial render so the page doesn't jump.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "reduced";
    itemRefs.current[activeSection]?.scrollIntoView({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [activeSection]);

  return (
    <section aria-labelledby="audio-transcript-title">
      <h3 id="audio-transcript-title">{t("Transcript")}</h3>
      <div className="section-list">
        {sections.map((section, index) => (
          <article
            ref={(element) => {
              itemRefs.current[index] = element;
            }}
            className={`source-section${index === activeSection ? " is-current" : ""}`}
            aria-current={index === activeSection ? "step" : undefined}
            key={section.id}
          >
            <div className="section-meta">
              <h4 lang={section.heading ? language : undefined}>
                {section.heading ?? t("Section {n}").replace("{n}", String(index + 1))}
              </h4>
              {onRead ? (
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => onRead(index)}
                  disabled={!section.originalText.trim()}
                >
                  {t("Read from here")}
                </button>
              ) : null}
            </div>
            <div className="source-text" lang={language}>
              {section.originalText}
            </div>
            {section.imageDescriptions.length > 0 ? (
              <div className="source-derived-block">
                <h5>{t("Image description (AI-generated)")}</h5>
                <ul lang={language}>
                  {section.imageDescriptions.map((item) => (
                    <li key={item.description}>{item.description}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function CheckingSpeech({ processed }: { processed: ProcessedDocument }) {
  return (
    <div className="audio-reader">
      <p className="notice" role="note">
        <strong>Checking speech options.</strong> Looking for a configured
        server voice and a matching browser voice. No audio starts automatically.
        The transcript below is the extracted source.
      </p>
      <p className="status-region" role="status" aria-live="polite">
        Checking server and browser speech options…
      </p>
      <Transcript
        sections={processed.sections}
        activeSection={0}
        language={processed.language}
      />
    </div>
  );
}

function BrowserAudioReader({
  processed,
  serverAvailable,
  onUseServer,
}: {
  processed: ProcessedDocument;
  serverAvailable: boolean;
  onUseServer?: () => void;
}) {
  const supported = useSyncExternalStore<boolean | null>(
    subscribeToSpeechSupport,
    getSpeechSupport,
    () => null,
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [playback, setPlayback] = useState<PlaybackState>("idle");
  useScreenWakeLock(playback === "playing");
  const [activeSection, setActiveSection] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [message, setMessage] = useState("");
  const stoppedRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const prefix = languagePrefix(processed.language);
  const voice = useMemo(
    () =>
      voices.find((item) => {
        const lang = item.lang.toLowerCase();
        return prefix
          ? lang === prefix || lang.startsWith(`${prefix}-`)
          : true;
      }) ?? null,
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
      sectionSpeechText(processed.sections[index], processed.language),
    );
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = speed;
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
        <strong>Browser speech, not a validated Bangla voice.</strong>{" "}
        {serverAvailable
          ? "Browser speech was selected instead of the configured server voice."
          : "Server-side speech is unavailable or not configured."}{" "}
        Playback uses the speech voice installed in this browser. Voice
        availability and pronunciation vary by device, and some voices may use a
        network service. The active section is highlighted, but sentence-level
        audio alignment is not available. No audio starts automatically. The
        transcript below is the extracted source.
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
          this browser. The transcript is still available.
          {serverAvailable
            ? " The configured server voice could not be used."
            : " Server-side Bangla speech is not configured."}
        </p>
      ) : null}

      {supported && voice ? (
        <div className="audio-workspace">
          <div className="audio-controls-panel">
            <div className="audio-controls" role="group" aria-label="Speech controls">
              <button
                type="button"
                className="button button-primary"
                onClick={() => speakFrom(activeSection)}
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
            <div className="audio-secondary-controls">
              {processed.sections.length > 1 ? (
                <div className="audio-section-nav">
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    disabled={activeSection <= 0}
                    onClick={() => speakFrom(activeSection - 1)}
                  >
                    Previous section
                  </button>
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    disabled={activeSection >= processed.sections.length - 1}
                    onClick={() => speakFrom(activeSection + 1)}
                  >
                    Next section
                  </button>
                </div>
              ) : null}
              <label className="speed-control">
                <span>Speed</span>
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                >
                  {SPEED_OPTIONS.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}x
                    </option>
                  ))}
                </select>
              </label>
              {serverAvailable && onUseServer ? (
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => {
                    stop();
                    onUseServer();
                  }}
                >
                  Use server speech
                </button>
              ) : null}
            </div>
            <p className="field-hint">
              Voice: {voice.name} ({voice.lang}). Section {activeSection + 1} of{" "}
              {processed.sections.length}.
            </p>
            <p className="status-region" role="status" aria-live="polite">
              {supported === null ? "Checking for speech support…" : statusText}
            </p>
          </div>
          <Transcript
            sections={processed.sections}
            activeSection={activeSection}
            language={processed.language}
            onRead={speakFrom}
          />
        </div>
      ) : (
        <>
          <p className="status-region" role="status" aria-live="polite">
            {supported === null ? "Checking for speech support…" : statusText}
          </p>
          <Transcript
            sections={processed.sections}
            activeSection={activeSection}
            language={processed.language}
          />
        </>
      )}
    </div>
  );
}

function ServerAudioReader({
  processed,
  capability,
  onUseBrowser,
}: {
  processed: ProcessedDocument;
  capability: SpeechCapability;
  onUseBrowser: () => void;
}) {
  const browserSupported = useSyncExternalStore<boolean | null>(
    subscribeToSpeechSupport,
    getSpeechSupport,
    () => null,
  );
  const language = speechLanguage(processed.language);
  const voice = capability.voices?.[language];
  const chunksBySection = useMemo(
    () =>
      processed.sections.map((section) =>
        splitSpeechText(
          sectionSpeechText(section, processed.language),
          TTS_LIMITS.maxChars,
        ),
      ),
    [processed.sections, processed.language],
  );
  const [playback, setPlayback] = useState<PlaybackState>("idle");
  useScreenWakeLock(playback === "playing");
  const [activeSection, setActiveSection] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [message, setMessage] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const playTokenRef = useRef(0);
  const mountedRef = useRef(true);

  const revokeUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const clearAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    revokeUrl();
  };

  useEffect(() => {
    mountedRef.current = true;
    const audio = new Audio();
    audio.preload = "none";
    audioRef.current = audio;

    return () => {
      mountedRef.current = false;
      playTokenRef.current += 1;
      requestRef.current?.abort();
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      revokeUrl();
    };
  }, []);

  const nextPosition = (sectionIndex: number, chunkIndex: number) => {
    let nextSection = sectionIndex;
    let nextChunk = chunkIndex + 1;
    while (nextSection < chunksBySection.length) {
      if (nextChunk < chunksBySection[nextSection].length) {
        return { section: nextSection, chunk: nextChunk };
      }
      nextSection += 1;
      nextChunk = 0;
    }
    return null;
  };

  const playAt = async (sectionIndex: number, chunkIndex: number) => {
    if (!mountedRef.current) return;
    const chunks = chunksBySection[sectionIndex] ?? [];
    const text = chunks[chunkIndex];
    if (!text) {
      setPlayback("ended");
      return;
    }

    playTokenRef.current += 1;
    const token = playTokenRef.current;
    requestRef.current?.abort();
    requestRef.current = null;
    clearAudio();
    setActiveSection(sectionIndex);
    setPlayback("loading");
    setMessage("");

    const controller = new AbortController();
    requestRef.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TTS_LIMITS.clientTimeoutMs);

    try {
      const response = await fetch("/api/speech", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language,
          text,
          sectionId: processed.sections[sectionIndex]?.id,
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!response.ok) {
        let nextStep =
          "Server speech could not be generated. The transcript is still available.";
        try {
          const payload = (await response.json()) as {
            error?: { nextStep?: string };
          };
          if (payload.error?.nextStep) nextStep = payload.error.nextStep;
        } catch {
          // Keep the safe fallback message.
        }
        throw new Error(nextStep);
      }

      const blob = await response.blob();
      if (token !== playTokenRef.current || !mountedRef.current) return;
      if (blob.size === 0) {
        throw new Error(
          "The server returned empty audio. The transcript is still available.",
        );
      }

      const audio = audioRef.current;
      if (!audio) return;
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      audio.src = url;
      audio.playbackRate = speed;
      audio.onended = () => {
        if (token !== playTokenRef.current) return;
        const next = nextPosition(sectionIndex, chunkIndex);
        if (next) {
          void playAt(next.section, next.chunk);
        } else {
          revokeUrl();
          setPlayback("ended");
        }
      };
      audio.onerror = () => {
        if (token !== playTokenRef.current) return;
        setPlayback("error");
        setMessage(
          "The browser could not play the generated audio. The transcript is still available.",
        );
      };

      try {
        await audio.play();
      } catch {
        if (token !== playTokenRef.current) return;
        setPlayback("error");
        setMessage(
          "The generated audio could not be played. The transcript is still available.",
        );
        return;
      }
      if (token === playTokenRef.current) setPlayback("playing");
    } catch (error) {
      if (token !== playTokenRef.current || !mountedRef.current) return;
      if (error instanceof Error && error.name === "AbortError") {
        if (timedOut) {
          setPlayback("error");
          setMessage(
            "Server speech took too long. The transcript is still available.",
          );
        }
        return;
      }
      setPlayback("error");
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : "Server speech could not be generated. The transcript is still available.",
      );
    } finally {
      window.clearTimeout(timer);
      if (requestRef.current === controller) requestRef.current = null;
    }
  };

  const stop = () => {
    playTokenRef.current += 1;
    requestRef.current?.abort();
    requestRef.current = null;
    clearAudio();
    setPlayback("idle");
    setActiveSection(0);
    setMessage("");
  };

  const pause = () => {
    audioRef.current?.pause();
    setPlayback("paused");
  };

  const resume = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setMessage("");
    void audio
      .play()
      .then(() => setPlayback("playing"))
      .catch(() => {
        setPlayback("error");
        setMessage(
          "The generated audio could not be resumed. The transcript is still available.",
        );
      });
  };

  const statusText =
    playback === "loading"
      ? `Preparing section ${activeSection + 1} audio…`
      : playback === "playing"
        ? `Reading section ${activeSection + 1} aloud.`
        : playback === "paused"
          ? "Server audio is paused."
          : playback === "ended"
            ? "Server audio finished."
            : playback === "error"
              ? message
              : "Server audio is ready. Playback starts only when you choose Play.";

  return (
    <div className="audio-reader">
      <p className="notice" role="note">
        <strong>Server-generated speech.</strong> Playback uses the configured{" "}
        {capability.provider ?? "server"} synthesis voice
        {voice ? ` (${voice})` : ""}. It is a generated reading of the extracted
        source, not a recording. Voice quality and Bangla pronunciation have not
        been validated in this build. The active section is highlighted, but
        sentence-level audio alignment is not available. No audio starts
        automatically. The transcript below is the extracted source.
      </p>

      <div className="audio-workspace">
        <div className="audio-controls-panel">
          <div className="audio-controls" role="group" aria-label="Server speech controls">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void playAt(activeSection, 0)}
              disabled={
                playback === "loading" ||
                playback === "playing" ||
                playback === "paused"
              }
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
              disabled={
                playback !== "loading" &&
                playback !== "playing" &&
                playback !== "paused"
              }
            >
              Stop
            </button>
          </div>
          <div className="audio-secondary-controls">
            {processed.sections.length > 1 ? (
              <div className="audio-section-nav">
                <button
                  type="button"
                  className="button button-secondary button-small"
                  disabled={activeSection <= 0 || playback === "loading"}
                  onClick={() => void playAt(activeSection - 1, 0)}
                >
                  Previous section
                </button>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  disabled={
                    activeSection >= processed.sections.length - 1 ||
                    playback === "loading"
                  }
                  onClick={() => void playAt(activeSection + 1, 0)}
                >
                  Next section
                </button>
              </div>
            ) : null}
            <label className="speed-control">
              <span>Speed</span>
              <select
                aria-label="Server playback speed"
                value={speed}
                onChange={(event) => {
                  const nextSpeed = Number(event.target.value);
                  setSpeed(nextSpeed);
                  if (audioRef.current) audioRef.current.playbackRate = nextSpeed;
                }}
              >
                {SPEED_OPTIONS.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>
            </label>
            {browserSupported ? (
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => {
                  stop();
                  onUseBrowser();
                }}
              >
                Use browser speech
              </button>
            ) : null}
          </div>
          <p className="field-hint">
            Voice: {voice ?? "configured server voice"}. Section{" "}
            {activeSection + 1} of {processed.sections.length}.
          </p>

          <p className="status-region" role="status" aria-live="polite">
            {statusText}
          </p>
        </div>

        <Transcript
          sections={processed.sections}
          activeSection={activeSection}
          language={processed.language}
          onRead={(index) => void playAt(index, 0)}
        />
      </div>
    </div>
  );
}

export function AudioReader({ document: processed }: { document: ProcessedDocument }) {
  const [capability, setCapability] = useState<SpeechCapability | null>(null);
  const [preferBrowser, setPreferBrowser] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetch("/api/speech", {
      signal: controller.signal,
      cache: "no-store",
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Speech status unavailable.");
        return (await response.json()) as SpeechStatusSuccess;
      })
      .then((payload) => {
        if (active) setCapability(payload.speech ?? { configured: false });
      })
      .catch(() => {
        if (active) setCapability({ configured: false });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (capability === null) {
    return <CheckingSpeech processed={processed} />;
  }

  if (capability.configured && !preferBrowser) {
    return (
      <ServerAudioReader
        processed={processed}
        capability={capability}
        onUseBrowser={() => setPreferBrowser(true)}
      />
    );
  }

  return (
    <BrowserAudioReader
      processed={processed}
      serverAvailable={capability.configured}
      onUseServer={
        capability.configured ? () => setPreferBrowser(false) : undefined
      }
    />
  );
}
