"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { ClarityFeedback } from "@/components/feedback/clarity-feedback";
import { usePreferences } from "@/components/preferences-provider";
import { LANGUAGE_LABELS } from "@/lib/config";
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

function subscribeToSpeechSupport() {
  return () => undefined;
}

function getSpeechSupport(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function saveCustomCards(cards: CommunicationCard[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      COMMUNICATION_STORAGE_KEY,
      serializeCustomCards(cards),
    );
    return true;
  } catch {
    return false;
  }
}

export function CommunicationBoard() {
  const { preferences, t } = usePreferences();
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
  const [query, setQuery] = useState("");
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const filterTouched = useRef(false);
  const draftLanguageTouched = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const closeDialogRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);
  const confirmDeleteRef = useRef<HTMLButtonElement | null>(null);
  const deleteReturnFocusRef = useRef<HTMLButtonElement | null>(null);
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
  const visibleCards = useMemo(() => {
    const byLanguage = filterCards(allCards, filter);
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return byLanguage;
    return byLanguage.filter((card) =>
      card.text.toLowerCase().includes(trimmed),
    );
  }, [allCards, filter, query]);

  const expandedCard = useMemo(
    () => allCards.find((card) => card.id === expandedCardId) ?? null,
    [allCards, expandedCardId],
  );

  useEffect(() => {
    if (!expandedCardId) return;
    closeDialogRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusableElements = () => {
      const dialog = dialogRef.current;
      if (!dialog) return [];
      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setExpandedCardId(null);
        returnFocusRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusableElements();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const focusIsInside = Boolean(
        active && dialogRef.current?.contains(active),
      );

      if (event.shiftKey && (active === first || !focusIsInside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !focusIsInside)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [expandedCardId]);

  useEffect(() => {
    if (pendingDelete) confirmDeleteRef.current?.focus();
  }, [pendingDelete]);

  const stopSpeaking = () => {
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  };

  const speak = (card: CommunicationCard) => {
    const voice = voiceByLanguage[card.language];
    if (!supported || !voice) {
      setAnnouncement(
        card.language === "bn"
          ? t("No Bangla voice is installed in this browser.")
          : t("No English voice is installed in this browser."),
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
      setAnnouncement(t("Finished reading the card."));
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeakingId(null);
      if (event.error === "canceled" || event.error === "interrupted") return;
      setAnnouncement(
        t("Speech playback failed. The card text is still available."),
      );
    };
    utteranceRef.current = utterance;
    setSpeakingId(card.id);
    setAnnouncement(t("Reading card aloud: {text}", { text: card.text }));
    synth.speak(utterance);
  };

  const addCard = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (customCards.length >= MAX_CUSTOM_CARDS) {
      setAnnouncement(
        t("You can save up to {count} custom cards in this browser.", {
          count: MAX_CUSTOM_CARDS,
        }),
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
        t("Enter card text under {count} characters.", {
          count: MAX_CARD_TEXT_CHARS,
        }),
      );
      return;
    }

    const nextCards = [...customCards, card];
    setCustomCards(nextCards);
    setDraft("");
    setAnnouncement(
      saveCustomCards(nextCards)
        ? t("Custom card added and saved in this browser.")
        : t("Custom card added for this session. Browser storage is unavailable, so it will not be saved."),
    );
  };

  const deleteCard = (id: string) => {
    if (speakingId === id) stopSpeaking();
    const card = customCards.find((item) => item.id === id);
    const nextCards = customCards.filter((item) => item.id !== id);
    setCustomCards(nextCards);
    setPendingDelete(null);
    const saved = saveCustomCards(nextCards);
    window.requestAnimationFrame(() => {
      if (card) {
        document.getElementById("communication-card-text")?.focus();
      }
    });
    setAnnouncement(
      saved
        ? t("Custom card deleted from this browser.")
        : t("Custom card deleted for this session. Browser storage is unavailable, so other saved cards could not be updated."),
    );
  };

  const cancelDelete = () => {
    const target = deleteReturnFocusRef.current;
    setPendingDelete(null);
    window.requestAnimationFrame(() => target?.focus());
  };

  const applyFilter = (next: CommunicationFilter) => {
    filterTouched.current = true;
    setFilter(next);
    setPendingDelete(null);
  };

  return (
    <div className="communication-layout">
      <p className="notice" role="note">
        <strong>{t("Quick communication, stored in this browser when available.")}</strong>{" "}
        {t(
          "These cards can help show a short message or read it aloud. They are not a medical device, a complete AAC system, speech-to-text, or a sign-language translation. Browser speech depends on the voices installed on this device; some voices may use a network service. No card or custom text is sent to the Shobai server.",
        )}
      </p>

      <section className="communication-toolbar" aria-labelledby="card-filter-title">
        <h2 id="card-filter-title">{t("Choose cards")}</h2>
        <div
          className="communication-filter"
          role="group"
          aria-label={t("Filter communication cards by language")}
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
              {t(option.label)}
            </button>
          ))}
        </div>
        <div className="communication-search">
          <label htmlFor="communication-search" className="visually-hidden">
            {t("Search cards")}
          </label>
          <input
            id="communication-search"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Search phrases…")}
            autoComplete="off"
          />
        </div>
        {speakingId ? (
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={stopSpeaking}
          >
            {t("Stop reading")}
          </button>
        ) : null}
      </section>

      {supported && !voiceByLanguage.bn ? (
        <p className="field-hint" role="status">
          {t(
            "No Bangla browser voice is installed. Bangla cards remain available to show, but cannot be read aloud with browser speech on this device.",
          )}
        </p>
      ) : null}
      {supported && !voiceByLanguage.en ? (
        <p className="field-hint" role="status">
          {t(
            "No English browser voice is installed. English cards remain available to show, but cannot be read aloud with browser speech on this device.",
          )}
        </p>
      ) : null}

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      {visibleCards.length > 0 ? (
        <div className="communication-grid" aria-label={t("Communication cards")}>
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
                  {card.custom ? ` · ${t("Your card")}` : ""}
                </p>
                <div className="communication-card-actions">
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    aria-label={`${t("Read aloud")}: ${card.text}`}
                    disabled={!supported || !voice || isSpeaking}
                    onClick={() => speak(card)}
                  >
                    {isSpeaking ? t("Reading…") : t("Read aloud")}
                  </button>
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    aria-label={`${t("Show large")}: ${card.text}`}
                    onClick={(event) => {
                      returnFocusRef.current = event.currentTarget;
                      setExpandedCardId(card.id);
                    }}
                  >
                    {t("Show large")}
                  </button>
                  {card.custom ? (
                    pendingDelete === card.id ? (
                      <>
                        <button
                          ref={confirmDeleteRef}
                          type="button"
                          className="button button-secondary button-small"
                          onClick={() => deleteCard(card.id)}
                        >
                          {t("Confirm delete")}
                        </button>
                        <button
                          type="button"
                          className="button button-secondary button-small"
                          onClick={cancelDelete}
                        >
                          {t("Cancel")}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={(event) => {
                          deleteReturnFocusRef.current = event.currentTarget;
                          setPendingDelete(card.id);
                          setAnnouncement(t("Confirm deleting this custom card."));
                        }}
                      >
                        {t("Delete")}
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
          {t("No cards match this language filter.")}
        </p>
      )}

      <section className="communication-add" aria-labelledby="add-card-title">
        <h2 id="add-card-title">{t("Add your own card")}</h2>
        <p className="field-hint" id="add-card-help">
          {t(
            "Up to {chars} characters. Custom cards are normally saved in this browser only and are not sent to the server. If browser storage is blocked, they last only for this session. A maximum of {cards} custom cards can be saved.",
          )
            .replace("{chars}", String(MAX_CARD_TEXT_CHARS))
            .replace("{cards}", String(MAX_CUSTOM_CARDS))}
        </p>
        <form className="communication-form" onSubmit={addCard}>
          <div className="form-row">
            <label htmlFor="communication-card-text">{t("Card text")}</label>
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
            <label htmlFor="communication-card-language">{t("Language")}</label>
            <select
              id="communication-card-language"
              value={draftLanguage}
              onChange={(event) => {
                draftLanguageTouched.current = true;
                setDraftLanguage(event.target.value as CommunicationLanguage);
              }}
            >
              <option value="bn">{t("Bangla")}</option>
              <option value="en">{t("English")}</option>
            </select>
          </div>
          <button
            type="submit"
            className="button button-primary"
            disabled={customCards.length >= MAX_CUSTOM_CARDS}
          >
            {t("Add card")}
          </button>
        </form>
        <p className="field-hint">{announcement}</p>
      </section>

      <ClarityFeedback
        context={{
          surface: "communication",
          language: filter === "all" ? preferences.language : filter,
        }}
      />

      {expandedCard ? (
        <div
          className="card-focus-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="expanded-card-text"
        >
          <div className="card-focus-dialog" ref={dialogRef}>
            <p className="communication-card-meta">
              {LANGUAGE_LABELS[expandedCard.language]}
            </p>
            <p
              id="expanded-card-text"
              className="card-focus-text"
              lang={expandedCard.language}
            >
              {expandedCard.text}
            </p>
            <div className="card-focus-actions">
              <button
                type="button"
                className="button button-primary"
                disabled={
                  !supported ||
                  !voiceByLanguage[expandedCard.language] ||
                  speakingId === expandedCard.id
                }
                onClick={() => speak(expandedCard)}
              >
                {speakingId === expandedCard.id ? t("Reading…") : t("Read aloud")}
              </button>
              <button
                ref={closeDialogRef}
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setExpandedCardId(null);
                  returnFocusRef.current?.focus();
                }}
              >
                {t("Close")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
