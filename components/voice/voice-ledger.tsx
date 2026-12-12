"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AudioRecorder } from "@/components/reader/audio-recorder";
import { usePreferences } from "@/components/preferences-provider";
import { getBrowserWhisperProvider, supportsBrowserLanguage } from "@/lib/stt/browser-whisper";
import {
  addLedgerEntry,
  createLedgerEntry,
  LEDGER_STORAGE_KEY,
  parseLedger,
  removeLedgerEntry,
  serializeLedger,
  summarizeLedger,
  type LedgerEntry,
} from "@/lib/voice/ledger";
import { parseVoiceCommand, type VoiceDraft } from "@/lib/voice/parse";
import type { TranscriptionCapability } from "@/types/speech";

const UNIT_OPTIONS = [
  { value: "", label: "No unit" },
  { value: "kg", label: "কেজি / kg" },
  { value: "g", label: "গ্রাম / g" },
  { value: "L", label: "লিটার / L" },
  { value: "ml", label: "মিলি / ml" },
  { value: "piece", label: "পিস / piece" },
  { value: "packet", label: "প্যাকেট / packet" },
  { value: "dozen", label: "ডজন / dozen" },
  { value: "bag", label: "বস্তা / bag" },
  { value: "ton", label: "টন / ton" },
  { value: "maund", label: "মন / maund" },
  { value: "seer", label: "সের / seer" },
] as const;

const INTENT_OPTIONS = [
  { value: "", label: "Choose one" },
  { value: "sale", label: "Sale" },
  { value: "purchase", label: "Purchase" },
  { value: "stock", label: "Stock check" },
  { value: "price", label: "Price check" },
] as const;

function numberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function formatMoney(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}

function spokenQuantity(quantity: number | null, unit: string | null): string {
  if (quantity === null) return "";
  return `${quantity}${unit ? ` ${unit}` : ""}`;
}

export function VoiceLedger() {
  const { preferences, hydrated, t } = usePreferences();
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [speechStatus, setSpeechStatus] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
  const [transcriptionCapability, setTranscriptionCapability] =
    useState<TranscriptionCapability | null>(null);
  const [capabilityReady, setCapabilityReady] = useState(false);
  const [transcribeLanguage, setTranscribeLanguage] = useState<"bn" | "en">(
    preferences.language,
  );
  const languageTouched = useRef(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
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
      setTranscribeLanguage(preferences.language);
    }
  }, [hydrated, preferences.language]);

  useEffect(() => {
    try {
      // Hydration-safe: localStorage is only available in the browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEntries(parseLedger(window.localStorage.getItem(LEDGER_STORAGE_KEY)));
    } catch {
      setEntries([]);
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(LEDGER_STORAGE_KEY, serializeLedger(entries));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnnouncement(
        t("Browser storage is unavailable, so this entry is only in the current tab."),
      );
    }
  }, [entries, storageReady, t]);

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
    if (!("speechSynthesis" in window)) return;
    const update = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", update);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (value: string, language: "bn" | "en") => {
    if (!("speechSynthesis" in window)) {
      setSpeechStatus(t("This browser has no speech synthesis, so the entry was saved silently."));
      return;
    }
    const voice = voicesRef.current.find((candidate) => {
      const lang = candidate.lang.toLowerCase();
      return language === "bn"
        ? lang === "bn" || lang.startsWith("bn-")
        : lang === "en" || lang.startsWith("en-");
    });
    if (!voice) {
      setSpeechStatus(
        language === "bn"
          ? t("No Bangla voice is installed on this device, so the entry was saved without read-back.")
          : t("No English voice is installed on this device, so the entry was saved without read-back."),
      );
      return;
    }
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeechStatus(t("Read-back started."));
  };

  const parse = (value = text) => {
    setFormMessage(null);
    const parsed = parseVoiceCommand(value);
    if (!parsed) {
      setDraft(null);
      setFormMessage(t("Type or say a command first."));
      return;
    }
    setDraft(parsed);
    if (parsed.notes.length > 0) {
      setAnnouncement(parsed.notes.join(" "));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    parse();
  };

  const transcribe = async () => {
    if (!audioFile) {
      setTranscriptionError(t("Record or choose audio first."));
      return;
    }
    if (!capabilityReady) {
      setTranscriptionError(t("Checking transcription availability. Please wait a moment."));
      return;
    }
    if (transcriptionCapability?.configured && !consent) {
      setTranscriptionError(t("Tick the consent box before sending audio to Groq."));
      return;
    }
    setTranscribing(true);
    setTranscriptionError(null);

    const formData = new FormData();
    formData.set("file", audioFile);
    formData.set("language", transcribeLanguage);

    let resultText: string | null = null;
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
          resultText = payload.result.text;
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

    if (!resultText && supportsBrowserLanguage(transcribeLanguage)) {
      try {
        const result = await getBrowserWhisperProvider().transcribe({
          audio: audioFile,
          duration: 0,
          language: transcribeLanguage,
        });
        resultText = result.text;
      } catch {
        // Keep the server message below.
      }
    }

    if (!mountedRef.current) return;

    if (resultText) {
      setText(resultText);
      parse(resultText);
      setAnnouncement(t("Transcript ready. Check the fields before saving."));
    } else {
      setTranscriptionError(
        serverMessage ||
          (transcribeLanguage === "bn"
            ? t(
                "Bangla voice input needs a configured Groq key in this build. Type the command below instead.",
              )
            : t("Voice input failed. Type the command below instead.")),
      );
    }
    setTranscribing(false);
  };

  const updateDraft = (patch: Partial<VoiceDraft>) => {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  };

  const save = () => {
    if (!draft || (draft.intent !== "sale" && draft.intent !== "purchase")) return;
    if (!draft.item.trim()) {
      setFormMessage(t("Add the item name before saving."));
      return;
    }
    if (draft.amount === null) {
      setFormMessage(t("Add the amount in taka before saving."));
      return;
    }

    const entry = createLedgerEntry({
      intent: draft.intent,
      item: draft.item,
      quantity: draft.quantity,
      unit: draft.unit,
      amount: draft.amount,
    });
    setEntries((current) => addLedgerEntry(current, entry));
    setAnnouncement(
      t("Saved {intent} of {item} for {amount}.").replace(
        "{intent}",
        draft.intent === "sale" ? t("sale") : t("purchase"),
      )
        .replace("{item}", entry.item)
        .replace("{amount}", formatMoney(entry.amount ?? 0)),
    );
    const banglaCommand = /[\u0980-\u09FF]/.test(`${entry.item} ${draft.rawText}`);
    const spoken = banglaCommand
      ? draft.intent === "sale"
        ? `বিক্রি হয়েছে ${entry.item} ${spokenQuantity(entry.quantity, entry.unit)} ${entry.amount} টাকা।`
        : `কেনা হয়েছে ${entry.item} ${spokenQuantity(entry.quantity, entry.unit)} ${entry.amount} টাকা।`
      : `${draft.intent === "sale" ? "Sale recorded" : "Purchase recorded"}: ${entry.item} ${spokenQuantity(entry.quantity, entry.unit)} for ${entry.amount} taka.`;
    speak(spoken, banglaCommand ? "bn" : "en");
    setDraft(null);
    setText("");
    setAudioFile(null);
    setConsent(false);
  };

  const confirmDelete = (id: string) => {
    setEntries((current) => removeLedgerEntry(current, id));
    setPendingDelete(null);
    setAnnouncement(t("Entry deleted from this browser."));
  };

  const summary = summarizeLedger(entries);
  const saveDisabled =
    !draft ||
    (draft.intent !== "sale" && draft.intent !== "purchase") ||
    !draft.item.trim() ||
    draft.amount === null;

  return (
    <div className="voice-layout">
      <p className="notice" role="note">
        <strong>{t("A local notebook, not accounting software.")}</strong>{" "}
        {t(
          "Sales and purchases are stored only in this browser. They are not sent to Shobai, are not a tax record, and can be lost if browser data is cleared. Always check the amount before saving.",
        )}
      </p>

      <section className="reader-panel" aria-labelledby="voice-input-title">
        <h2 id="voice-input-title">{t("Speak or type an entry")}</h2>
        <p className="field-hint">
          {t(
            "Example: “দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম” (sold 2 kg of rice for 120 taka). Numbers can be Bangla digits or words.",
          )}
        </p>

        <div className="voice-recorder">
          <AudioRecorder
            onRecorded={(recorded) => {
              setAudioFile(recorded);
              setTranscriptionError(null);
            }}
            disabled={transcribing}
          />
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="voice-language">{t("Spoken language")}</label>
              <select
                id="voice-language"
                value={transcribeLanguage}
                onChange={(event) => {
                  languageTouched.current = true;
                  setTranscribeLanguage(event.target.value as "bn" | "en");
                }}
              >
                <option value="bn">বাংলা (Bangla)</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="form-group">
              <button
                type="button"
                className="button button-secondary"
                disabled={
                  !audioFile ||
                  transcribing ||
                  Boolean(transcriptionCapability?.configured && !consent)
                }
                onClick={() => void transcribe()}
              >
                {transcribing ? t("Transcribing…") : t("Transcribe recording")}
              </button>
            </div>
          </div>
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
                    "Audio is sent to Groq for transcription and is not stored by Shobai. Groq's terms apply. Without consent, type the command instead.",
                  )}
                </span>
              </span>
            </label>
          ) : (
            <p className="field-hint">
              {t(
                "Server transcription is not configured. English can use on-device transcription; Bangla voice input needs a Groq key.",
              )}
            </p>
          )}
          {transcriptionCapability?.configured && !consent ? (
            <p className="field-hint">
              {t("Tick the consent box to enable server transcription.")}
            </p>
          ) : null}
          {transcriptionError ? (
            <div className="error-summary" role="alert">
              <strong>{t("Voice input did not complete")}</strong>
              <p>{transcriptionError}</p>
            </div>
          ) : null}
        </div>

        <form className="reader-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="voice-command">{t("Command")}</label>
            <textarea
              id="voice-command"
              rows={3}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t("দুই কেজি চাল একশো বিশ টাকা বিক্রি করলাম")}
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="button button-primary">
              {t("Read command")}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setText("");
                setDraft(null);
                setFormMessage(null);
                setAudioFile(null);
                setTranscriptionError(null);
              }}
            >
              {t("Clear")}
            </button>
          </div>
        </form>
        {formMessage ? (
          <div className="error-summary" role="alert">
            <strong>{t("Check the command")}</strong>
            <p>{formMessage}</p>
          </div>
        ) : null}
      </section>

      {draft ? (
        <section className="reader-panel" aria-labelledby="voice-confirm-title">
          <h2 id="voice-confirm-title">{t("Check before saving")}</h2>
          <p className={`badge badge-${draft.confidence === "high" ? "complete" : "partial"}`}>
            {draft.confidence === "high"
              ? t("High confidence")
              : draft.confidence === "medium"
                ? t("Some fields are missing")
                : t("Low confidence")}
          </p>
          {draft.notes.length > 0 ? (
            <ul className="field-hint">
              {draft.notes.map((note) => (
                <li key={note}>{t(note)}</li>
              ))}
            </ul>
          ) : null}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="draft-intent">{t("What happened?")}</label>
              <select
                id="draft-intent"
                value={draft.intent ?? ""}
                onChange={(event) =>
                  updateDraft({
                    intent: (event.target.value || null) as VoiceDraft["intent"],
                  })
                }
              >
                {INTENT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="draft-item">{t("Item")}</label>
              <input
                id="draft-item"
                type="text"
                value={draft.item}
                maxLength={120}
                onChange={(event) => updateDraft({ item: event.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="draft-quantity">{t("Quantity")}</label>
              <input
                id="draft-quantity"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={draft.quantity ?? ""}
                onChange={(event) =>
                  updateDraft({ quantity: numberOrNull(event.target.value) })
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="draft-unit">{t("Unit")}</label>
              <select
                id="draft-unit"
                value={draft.unit ?? ""}
                onChange={(event) =>
                  updateDraft({ unit: event.target.value || null })
                }
              >
                {UNIT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="draft-amount">{t("Amount in taka")}</label>
              <input
                id="draft-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={draft.amount ?? ""}
                onChange={(event) =>
                  updateDraft({ amount: numberOrNull(event.target.value) })
                }
              />
            </div>
          </div>

          {draft.intent === "stock" || draft.intent === "price" ? (
            <p className="notice" role="note">
              {t(
                "This is a stock or price check, not a transaction, so it is not saved to the ledger.",
              )}
            </p>
          ) : null}

          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={saveDisabled}
              onClick={save}
            >
              {t("Save to ledger")}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setDraft(null);
                setText("");
              }}
            >
              {t("Cancel")}
            </button>
          </div>
        </section>
      ) : null}

      <section className="reader-panel" aria-labelledby="ledger-title">
        <div className="result-header">
          <div>
            <h2 id="ledger-title">{t("Local ledger")}</h2>
            <p className="field-hint">
              {t("Stored in this browser only. Nothing here is uploaded.")}
            </p>
          </div>
          {entries.length > 0 ? (
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => {
                if (
                  window.confirm(
                    t("Delete every entry from this browser? This cannot be undone."),
                  )
                ) {
                  setEntries([]);
                  setAnnouncement(t("All ledger entries deleted from this browser."));
                }
              }}
            >
              {t("Clear ledger")}
            </button>
          ) : null}
        </div>

        <dl className="ledger-summary">
          <div>
            <dt>{t("Sales")}</dt>
            <dd>
              {formatMoney(summary.salesTotal)}{" "}
              <span className="field-hint">
                {t("{count} entries").replace("{count}", String(summary.salesCount))}
              </span>
            </dd>
          </div>
          <div>
            <dt>{t("Purchases")}</dt>
            <dd>
              {formatMoney(summary.purchaseTotal)}{" "}
              <span className="field-hint">
                {t("{count} entries").replace("{count}", String(summary.purchaseCount))}
              </span>
            </dd>
          </div>
          <div>
            <dt>{t("Net")}</dt>
            <dd>{formatMoney(summary.net)}</dd>
          </div>
        </dl>

        {entries.length === 0 ? (
          <p className="field-hint">{t("No entries yet. Say or type a sale or purchase.")}</p>
        ) : (
          <ul className="ledger-list">
            {entries.map((entry) => (
              <li key={entry.id} className="ledger-entry">
                <div>
                  <p className="eyebrow">
                    {entry.intent === "sale" ? t("Sale") : t("Purchase")}
                  </p>
                  <p>
                    <strong>{entry.item}</strong>{" "}
                    {entry.quantity !== null ? (
                      <span>
                        {entry.quantity}
                        {entry.unit ? ` ${entry.unit}` : ""}
                      </span>
                    ) : null}
                  </p>
                  <p className="field-hint">
                    {entry.amount === null ? t("No amount") : formatMoney(entry.amount)} ·{" "}
                    <time dateTime={entry.createdAt}>
                      {new Date(entry.createdAt).toLocaleString()}
                    </time>
                  </p>
                </div>
                {pendingDelete === entry.id ? (
                  <div className="ledger-entry-actions">
                    <button
                      type="button"
                      className="button button-danger button-small"
                      onClick={() => confirmDelete(entry.id)}
                    >
                      {t("Delete")}
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-small"
                      onClick={() => setPendingDelete(null)}
                    >
                      {t("Keep")}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    onClick={() => setPendingDelete(entry.id)}
                    aria-label={t("Delete entry for {item}").replace("{item}", entry.item)}
                  >
                    {t("Delete")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {speechStatus ? (
          <p className="field-hint" role="status" aria-live="polite">
            {speechStatus}
          </p>
        ) : null}
        <p className="visually-hidden" role="status" aria-live="polite">
          {announcement}
        </p>
      </section>
    </div>
  );
}
