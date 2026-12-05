"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { usePreferences } from "@/components/preferences-provider";
import {
  COMMUNICATION_STORAGE_KEY,
  DEFAULT_CARDS,
  MAX_CARD_TEXT_CHARS,
  MAX_CUSTOM_CARDS,
  createCustomCard,
  filterCards,
  parseStoredCards,
  serializeCustomCards,
} from "@/lib/communication/cards";
import type {
  CommunicationCard,
  CommunicationFilter,
  CommunicationLanguage,
} from "@/types/communication";

const LANGUAGE_LABELS: Record<CommunicationLanguage, string> = {
  bn: "Bangla",
  en: "English",
};

function subscribeToSpeechSupport() {
  return () => undefined;
}

function getSpeechSupport(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function CommunicationBoard() {
  const { preferences } = usePreferences();
  const [customCards, setCustomCards] = useState<CommunicationCard[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [filter, setFilter] = useState<CommunicationFilter>(
    preferences.language,
  );
  const [draft, setDraft] = useState("");
  const [draftLanguage, setDraftLanguage] = useState<CommunicationLanguage>(
    preferences.language,
  );
  const [announcement, setAnnouncement] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const filterTouched = useRef(false);
  const draftLanguageTouched = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const supported = useSyncExternalStore<boolean | null>(
    subscribeToSpeechSupport,
    getSpeechSupport,
    () => null,
  );

  /* eslint-disable react-hooks/set-state-in-effect --
     Reading the local card store once on mount is an external-system sync. */
  useEffect(() => {
    try {
      setCustomCards(
        parseStoredCards(window.localStorage.getItem(COMMUNICATION_STORAGE_KEY)),
      );
    } catch {
      // Storage can be unavailable; the board still works for this session.
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    try {
      if (!hydrated) return;
      window.localStorage.setItem(
        COMMUNICATION_STORAGE_KEY,
        serializeCustomCards(customCards),
      );
    } catch {
      // Storage can be unavailable; the board still works for this session.
    }
  }, [customCards, hydrated]);

  useEffect(() => {
    if (!hydrated || filterTouched.current) return;
    setFilter(preferences.language);
  }, [hydrated, preferences.language]);

  useEffect(() => {
    if (!hydrated || draftLanguageTouched.current) return;
    setDraftLanguage(preferences.language);
  }, [hydrated, preferences.language]);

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

  const voiceByLanguage = useMemo<Record<CommunicationLanguage, SpeechSynthesisVoice | null>>(
    () => ({
      bn:
        voices.find((voice) => {
          const lang = voice.lang.toLowerCase();
          return lang === "bn" || lang.startsWith("bn-");
        }) ?? null,
      en:
        voices.find((voice) => {
          const lang = voice.lang.toLowerCase();
          return lang === "en" || lang.startsWith("en-");
        }) ?? null,
    }),
    [voices],
  );

  const allCards = useMemo(
    () => [...DEFAULT_CARDS, ...customCards],
    [customCards],
  );
  const visibleCards = useMemo(
    () => filterCards(allCards, filter),
    [allCards, filter],
  );

  const stopSpeaking = () => {
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  };

  const speak = (card: CommunicationCard) => {
    const voice = voiceByLanguage[card.language];
    if (!supported || !voice) {
      setAnnouncement(
        `No ${LANGUAGE_LABELS[card.language]} voice is installed in this browser.`,
      );
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(card.text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.9;
    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeakingId(null);
      setAnnouncement("Finished reading the card.");
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeakingId(null);
      if (event.error === "canceled" || event.error === "interrupted") return;
      setAnnouncement(
        "Speech playback failed. The card text is still available.",
      );
    };
    utteranceRef.current = utterance;
    setSpeakingId(card.id);
    setAnnouncement(`Reading card aloud: ${card.text}`);
    synth.speak(utterance);
  };

  const addCard = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (customCards.length >= MAX_CUSTOM_CARDS) {
      setAnnouncement(
        `You can save up to ${MAX_CUSTOM_CARDS} custom cards in this browser.`,
      );
      return;
    }

    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `card-${Date.now()}`;
    const card = createCustomCard(draft, draftLanguage, id);
    if (!card) {
      setAnnouncement(
        `Enter card text under ${MAX_CARD_TEXT_CHARS} characters.`,
      );
      return;
    }

    setCustomCards((current) => [...current, card]);
    setDraft("");
    setAnnouncement("Custom card added and saved in this browser.");
  };

  const deleteCard = (id: string) => {
    if (speakingId === id) stopSpeaking();
    setCustomCards((current) => current.filter((card) => card.id !== id));
    setPendingDelete(null);
    setAnnouncement("Custom card deleted.");
  };

  const applyFilter = (next: CommunicationFilter) => {
    filterTouched.current = true;
    setFilter(next);
    setPendingDelete(null);
  };

  return (
    <div className="communication-layout">
      <p className="notice" role="note">
        <strong>Quick communication, stored only in this browser.</strong> These
        cards can help show a short message or read it aloud. They are not a
        medical device, a complete AAC system, speech-to-text, or a sign-language
        translation. Browser speech depends on the voices installed on this
        device; some voices may use a network service. No card or custom text is
        sent to the Shobai server.
      </p>

      <section className="communication-toolbar" aria-labelledby="card-filter-title">
        <h2 id="card-filter-title">Choose cards</h2>
        <div
          className="communication-filter"
          role="group"
          aria-label="Filter communication cards by language"
        >
          {(
            [
              { value: "all", label: "All" },
              { value: "bn", label: "Bangla" },
              { value: "en", label: "English" },
            ] as const
          ).map((option) => (
            <button
              type="button"
              className={`button button-secondary button-small${
                filter === option.value ? " is-selected" : ""
              }`}
              key={option.value}
              aria-pressed={filter === option.value}
              onClick={() => applyFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        {speakingId ? (
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={stopSpeaking}
          >
            Stop reading
          </button>
        ) : null}
      </section>

      {supported && !voiceByLanguage.bn ? (
        <p className="field-hint" role="status">
          No Bangla browser voice is installed. Bangla cards remain available to
          show, but cannot be read aloud with browser speech on this device.
        </p>
      ) : null}
      {supported && !voiceByLanguage.en ? (
        <p className="field-hint" role="status">
          No English browser voice is installed. English cards remain available
          to show, but cannot be read aloud with browser speech on this device.
        </p>
      ) : null}

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      {visibleCards.length > 0 ? (
        <div className="communication-grid" aria-label="Communication cards">
          {visibleCards.map((card) => {
            const voice = voiceByLanguage[card.language];
            const isSpeaking = speakingId === card.id;
            return (
              <article className="communication-card" key={card.id}>
                <p
                  className="communication-card-text"
                  lang={card.language}
                  id={`card-text-${card.id}`}
                >
                  {card.text}
                </p>
                <p className="communication-card-meta">
                  {LANGUAGE_LABELS[card.language]}
                  {card.custom ? " · Your card" : ""}
                </p>
                <div className="communication-card-actions">
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    aria-label={`Read aloud: ${card.text}`}
                    disabled={!supported || !voice || isSpeaking}
                    onClick={() => speak(card)}
                  >
                    {isSpeaking ? "Reading…" : "Read aloud"}
                  </button>
                  {card.custom ? (
                    pendingDelete === card.id ? (
                      <>
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => deleteCard(card.id)}
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => setPendingDelete(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={() => {
                          setPendingDelete(card.id);
                          setAnnouncement("Confirm deleting this custom card.");
                        }}
                      >
                        Delete
                      </button>
                    )
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="communication-empty" role="status">
          No cards match this language filter.
        </p>
      )}

      <section className="communication-add" aria-labelledby="add-card-title">
        <h2 id="add-card-title">Add your own card</h2>
        <p className="field-hint" id="add-card-help">
          Up to {MAX_CARD_TEXT_CHARS} characters. Custom cards are stored in this
          browser only and are not sent to the server. A maximum of{" "}
          {MAX_CUSTOM_CARDS} custom cards can be saved.
        </p>
        <form className="communication-form" onSubmit={addCard}>
          <div className="form-row">
            <label htmlFor="communication-card-text">Card text</label>
            <input
              id="communication-card-text"
              type="text"
              value={draft}
              maxLength={MAX_CARD_TEXT_CHARS}
              onChange={(event) => setDraft(event.target.value)}
              aria-describedby="add-card-help"
              autoComplete="off"
            />
          </div>
          <div className="form-row">
            <label htmlFor="communication-card-language">Language</label>
            <select
              id="communication-card-language"
              value={draftLanguage}
              onChange={(event) => {
                draftLanguageTouched.current = true;
                setDraftLanguage(event.target.value as CommunicationLanguage);
              }}
            >
              <option value="bn">Bangla</option>
              <option value="en">English</option>
            </select>
          </div>
          <button
            type="submit"
            className="button button-primary"
            disabled={customCards.length >= MAX_CUSTOM_CARDS}
          >
            Add card
          </button>
        </form>
        <p className="field-hint">{announcement}</p>
      </section>
    </div>
  );
}
