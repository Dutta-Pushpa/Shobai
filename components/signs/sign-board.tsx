"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePreferences } from "@/components/preferences-provider";
import {
  buildYoutubeEmbedUrl,
  filterSigns,
  hasVerifiedBdslMedia,
  isVerifiedYoutubeEmbed,
  SIGN_CATEGORIES,
  SIGN_ENTRIES,
  type SignCategory,
  type SignEntry,
} from "@/lib/signs/data";

function subscribeToSpeechSupport() {
  return () => undefined;
}

function getSpeechSupport(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function subscribeToOnlineStatus(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);
  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
}

function getOnlineStatus(): boolean {
  if (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean") {
    return navigator.onLine;
  }
  return true;
}

export function SignCard({
  entry,
  language,
  supported,
  speakingId,
  onSpeak,
}: {
  entry: SignEntry;
  language: "bn" | "en";
  supported: boolean | null;
  speakingId: string | null;
  onSpeak: (entry: SignEntry) => void;
}) {
  const { t } = usePreferences();
  const [videoFailed, setVideoFailed] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);
  const isOnline = useSyncExternalStore<boolean>(
    subscribeToOnlineStatus,
    getOnlineStatus,
    getOnlineStatus,
  );
  const hasLocalVideo = hasVerifiedBdslMedia(entry);
  const hasYoutube = isVerifiedYoutubeEmbed(entry);
  const showLocalVideo = hasLocalVideo && !videoFailed;
  const showYoutube = !showLocalVideo && hasYoutube && isOnline && !iframeFailed;
  const phraseLabel = language === "bn" ? entry.bn : entry.en;

  return (
    <li className="sign-card">
      {showLocalVideo ? (
        <figure className="sign-media">
          <video
            controls
            preload="metadata"
            playsInline
            poster={entry.bdslPosterUrl ?? undefined}
            aria-label={t("Bangla Sign Language video for {phrase}", {
              phrase: phraseLabel,
            })}
            onError={() => setVideoFailed(true)}
          >
            <source
              src={entry.bdslVideoUrl}
              type="video/mp4"
              onError={() => setVideoFailed(true)}
            />
            {entry.bdslCaptionsVttUrl ? (
              <track
                kind="captions"
                src={entry.bdslCaptionsVttUrl}
                srcLang={language}
                label={t("Sign captions")}
                default
              />
            ) : null}
          </video>
          <figcaption className="sign-media-caption">
            {entry.isAiGenerated ? (
              <p className="sign-ai-warning" role="note">
                {t("AI-Generated Demo · AI can make mistakes — verify sign on Ishaara.ai")}
              </p>
            ) : null}
            <span className="sign-media-transcript">
              {t("Sign description: {text}", { text: entry.bdslTranscript })}
            </span>
            <span className="sign-media-meta">
              {t("Reviewed by {reviewer} · Licence: {license}", {
                reviewer: entry.bdslReviewer,
                license: entry.bdslLicense,
              })}
            </span>
          </figcaption>
        </figure>
      ) : showYoutube ? (
        <figure className="sign-media">
          <iframe
            className="sign-youtube-frame"
            src={buildYoutubeEmbedUrl(entry)}
            title={t("Bangla Sign Language video for {phrase}", {
              phrase: phraseLabel,
            })}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            onError={() => setIframeFailed(true)}
          />
          <figcaption className="sign-media-caption">
            <span className="sign-media-transcript">
              {t("Sign description: {text}", { text: entry.bdslTranscript })}
            </span>
            <span className="sign-media-meta">
              {t("Reviewed by {reviewer} · Source: YouTube ({channel}) · Online stream", {
                reviewer: entry.bdslReviewer,
                channel: entry.youtubeChannelName ?? "YouTube",
              })}
            </span>
          </figcaption>
        </figure>
      ) : (
        <>
          <span className="sign-pictogram" aria-hidden="true">
            {entry.pictogram}
          </span>
          <p className="field-hint">
            {hasYoutube && !isOnline
              ? t("Offline — showing pictogram.")
              : videoFailed || iframeFailed
                ? t("BdSL video could not load. Showing pictogram instead.")
                : t("BdSL clip pending review; showing pictogram.")}
          </p>
        </>
      )}
      <p className="sign-bangla" lang="bn">
        {entry.bn}
      </p>
      <p className="sign-english" lang="en">
        {entry.en}
      </p>
      <a
        className="sign-external-link"
        href={entry.ishaaraReferenceUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Look up {phrase} on Ishaara.ai (external site)", {
          phrase: phraseLabel,
        })}
      >
        {t("Ishaara.ai dictionary (external)")}
      </a>
      <button
        type="button"
        className="button button-secondary button-small"
        disabled={!supported || speakingId === entry.id}
        onClick={() => onSpeak(entry)}
      >
        {speakingId === entry.id ? t("Reading…") : t("Read this phrase aloud")}
      </button>
    </li>
  );
}

export function SignBoard({ entries = SIGN_ENTRIES }: { entries?: SignEntry[] }) {
  const { preferences, t } = usePreferences();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SignCategory | "all">("all");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const supported = useSyncExternalStore<boolean | null>(
    subscribeToSpeechSupport,
    getSpeechSupport,
    () => null,
  );
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const update = () => {
      voicesRef.current = synth.getVoices();
    };
    const frame = window.requestAnimationFrame(update);
    synth.addEventListener("voiceschanged", update);
    return () => {
      window.cancelAnimationFrame(frame);
      synth.removeEventListener("voiceschanged", update);
      synth.cancel();
    };
  }, [supported]);

  const visible = useMemo(
    () => filterSigns(entries, query, category),
    [entries, query, category],
  );

  const speak = (entry: SignEntry) => {
    if (!supported) {
      setMessage(t("This browser has no speech synthesis."));
      return;
    }
    const langPrefix = preferences.language;
    const voice =
      voicesRef.current.find((candidate) => {
        const lang = candidate.lang.toLowerCase();
        return langPrefix === "bn"
          ? lang === "bn" || lang.startsWith("bn-")
          : lang === "en" || lang.startsWith("en-");
      }) ?? null;
    if (!voice) {
      setMessage(
        langPrefix === "bn"
          ? t("No Bangla voice is installed in this browser.")
          : t("No English voice is installed in this browser."),
      );
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(
      langPrefix === "bn" ? entry.bn : entry.en,
    );
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.9;
    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeakingId(null);
      setMessage(t("Finished reading the phrase."));
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeakingId(null);
      if (event.error === "canceled" || event.error === "interrupted") return;
      setMessage(t("Speech playback failed. The phrase is still shown."));
    };
    utteranceRef.current = utterance;
    setSpeakingId(entry.id);
    setMessage(t("Reading the phrase aloud."));
    synth.speak(utterance);
  };

  const stop = () => {
    utteranceRef.current = null;
    setSpeakingId(null);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  return (
    <div className="sign-layout">
      <p className="notice" role="note">
        <strong>{t("Pictograms, not sign language.")}</strong>{" "}
        {t(
          "These cards show a picture and a short phrase for quick communication. They are not Bangla Sign Language signs, not a sign-language translation, and not a substitute for a qualified interpreter. Sign clips are not bundled because they need review and a licence.",
        )}
      </p>

      <section className="reader-panel" aria-labelledby="sign-search-title">
        <h2 id="sign-search-title">{t("Find a phrase")}</h2>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="sign-query">{t("Search Bangla or English")}</label>
            <input
              id="sign-query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="form-group">
            <label htmlFor="sign-category">{t("Category")}</label>
            <select
              id="sign-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as SignCategory | "all")
              }
            >
              {SIGN_CATEGORIES.map((option) => (
                <option key={option.id} value={option.id}>
                  {preferences.language === "bn" ? option.bn : option.en}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="field-hint" role="status" aria-live="polite">
          {t("{count} phrases shown.").replace("{count}", String(visible.length))}
        </p>
        {supported === false ? (
          <p className="field-hint">
            {t("This browser has no speech synthesis. Show the pictogram instead.")}
          </p>
        ) : null}
      </section>

      {visible.length === 0 ? (
        <p className="notice" role="note">
          {t("No phrase matches that search.")}
        </p>
      ) : (
        <ul className="sign-grid">
          {visible.map((entry) => (
            <SignCard
              key={entry.id}
              entry={entry}
              language={preferences.language}
              supported={supported}
              speakingId={speakingId}
              onSpeak={speak}
            />
          ))}
        </ul>
      )}

      {speakingId ? (
        <div className="form-actions">
          <button type="button" className="button button-secondary button-small" onClick={stop}>
            {t("Stop reading")}
          </button>
        </div>
      ) : null}
      <p className="field-hint" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
