"use client";

import Link from "next/link";
import { ClarityFeedback } from "@/components/feedback/clarity-feedback";
import { usePreferences } from "@/components/preferences-provider";

export function PrivacyContent() {
  const { t } = usePreferences();

  return (
    <section className="page-shell" aria-labelledby="privacy-title">
      <p className="eyebrow">{t("Plain-language notice")}</p>
      <h1 id="privacy-title">{t("Privacy notice")}</h1>
      <p className="lede">
        {t(
          "Shobai is a source-first accessibility tool. This notice describes the current build, not a future product or a legal certification. Last updated 8 December 2026.",
        )}
      </p>

      <div className="notice" role="note">
        <strong>{t("Do not upload content you are not allowed to share.")}</strong>
        <p>
          {t(
            "Processing happens when you submit content. Do not use Shobai for confidential records, passwords, financial details, or other sensitive material unless you have permission and have reviewed the provider disclosures below.",
          )}
        </p>
      </div>

      <div className="notice notice-success privacy-summary">
        <strong>{t("In short")}</strong>
        <ul>
          <li>{t("No account. Documents, images, and audio are processed in memory and not stored.")}</li>
          <li>{t("Preferences, communication cards, and the voice ledger stay in your browser.")}</li>
          <li>{t("AI, image description, server speech, and server transcription only run if you turn them on.")}</li>
          <li>{t("Microphone recordings stay in your browser until you choose to transcribe them. The microphone is released when you press Stop.")}</li>
        </ul>
      </div>

      <nav className="page-toc" aria-label={t("On this page")}>
        <h2 className="visually-hidden">{t("On this page")}</h2>
        <ul>
          <li><a href="#privacy-collect">{t("What the app receives")}</a></li>
          <li><a href="#privacy-storage">{t("Storage and retention")}</a></li>
          <li><a href="#privacy-providers">{t("Optional external providers")}</a></li>
          <li><a href="#privacy-rights">{t("Your choices and deletion")}</a></li>
          <li><a href="#privacy-limits">{t("What this notice does not claim")}</a></li>
        </ul>
      </nav>

      <div className="settings-layout">
        <section className="settings-form" aria-labelledby="privacy-collect">
          <h2 id="privacy-collect">{t("What the app receives")}</h2>
          <p>
            {t(
              "You choose the content: pasted text, a PDF, a PNG/JPEG image, or recorded audio. The server also receives ordinary request metadata needed to respond, such as a request ID, content type, size, and a client address or forwarded address for rate limiting.",
            )}
          </p>
          <p>
            {t(
              "Shobai has no accounts and does not ask for a name, email address, disability label, or other identity information. Do not put personal information into pasted text or uploaded files unless you intend to.",
            )}
          </p>
        </section>

        <section className="settings-form" aria-labelledby="privacy-storage">
          <h2 id="privacy-storage">{t("Storage and retention")}</h2>
          <ul>
            <li>
              <strong>{t("Documents are not stored by the app.")}</strong>{" "}
              {t(
                "Extraction and optional adaptation run in memory for the request. The app does not write uploaded files or extracted text to a database, object store, or file system.",
              )}
            </li>
            <li>
              <strong>{t("Rate-limit keys are short-lived.")}</strong>{" "}
              {t(
                "The server hashes the client key before using it. The default in-memory limiter keeps counts for the current process window. If an optional shared Upstash Redis store is configured, the hashed key expires after the rate-limit window (currently 10 minutes).",
              )}
            </li>
            <li>
              <strong>
                {t("Preferences, communication cards, and the voice ledger stay in your browser.")}
              </strong>{" "}
              {t(
                "They use local storage and are not sent to Shobai. Clearing site data removes them. Communication cards are user-created, and voice-ledger entries are saved only after you confirm them; Shobai does not save either on the server.",
              )}
            </li>
            <li>
              <strong>{t("Hosting logs are separate.")}</strong>{" "}
              {t(
                "The deployment platform or reverse proxy may keep standard access logs, including IP address and request path. Retention depends on that operator and is not controlled by the application code.",
              )}
            </li>
            <li>
              <strong>
                {t("Optional clarity feedback depends on server configuration.")}
              </strong>{" "}
              {t(
                "If you choose to submit the optional clarity rating form, your 1–5 rating, area, optional short note (up to 500 characters), and view metadata (such as mode, language, and status) are sent. Submitted document text and filenames are never included. If a feedback webhook is configured, the server sends the full payload there. Otherwise, an optional shared Redis store may receive only aggregate rating and area counts. If neither is configured, feedback is accepted but not stored. A note is free text, so do not include names, contact details, or other personal information.",
              )}
            </li>
          </ul>
        </section>

        <section className="settings-form" aria-labelledby="privacy-providers">
          <h2 id="privacy-providers">{t("Optional external providers")}</h2>
          <p>
            {t(
              "These features are off unless the server operator configures them. The browser never receives provider API keys.",
            )}
          </p>
          <ul>
            <li>
              <strong>{t("AI adaptation.")}</strong>{" "}
              {t(
                "If you explicitly tick the adaptation option and the server has an OpenAI-compatible provider configured, the extracted text for that request is sent to that provider. The provider may retain or process it under its own terms. The app does not send the original uploaded file or OCR image.",
              )}
            </li>
            <li>
              <strong>{t("Server speech.")}</strong>{" "}
              {t(
                "If you explicitly request server-generated audio and Azure Speech is configured, the selected text chunk is sent to Azure Speech. Audio is returned to the browser and is not stored by the app.",
              )}
            </li>
            <li>
              <strong>{t("AI image description.")}</strong>{" "}
              {t(
                "If you press Describe this image with AI and the server has a vision model configured, that one image is sent to the provider. The extracted text and other files are not sent. The provider may retain or process the image under its own terms. The app does not store the image or the description.",
              )}
            </li>
            <li>
              <strong>{t("Audio transcription.")}</strong>{" "}
              {t(
                "If you upload audio, tick the consent box, and Groq is configured, the audio file is sent to Groq for speech-to-text. Groq may process it under its own terms. Shobai does not store the audio or the transcript. Without Groq, English audio is transcribed on your device and is not uploaded; the speech model is downloaded once and cached by your browser.",
              )}
            </li>
            <li>
              <strong>{t("Live captions.")}</strong>{" "}
              {t(
                "Live captions use your browser's speech-recognition service. Depending on the browser, microphone audio may be sent to the browser vendor. Shobai does not receive or store that audio or the caption text.",
              )}
            </li>
            <li>
              <strong>{t("Browser speech.")}</strong>{" "}
              {t(
                "Browser speech runs on your device through your browser. Depending on the browser and voice, it may contact a vendor service. Shobai does not control that behavior.",
              )}
            </li>
          </ul>
          <p>
            {t(
              "The current public build may have no AI, vision, or server-speech provider configured. Check the status text in the reader, captions, or voice pages before using those options.",
            )}
          </p>
        </section>

        <section className="settings-form" aria-labelledby="privacy-rights">
          <h2 id="privacy-rights">{t("Your choices and deletion")}</h2>
          <p>
            {t(
              "You can avoid optional AI, image description, and server speech by leaving those controls off. You can clear browser-stored preferences, custom communication cards, and voice-ledger entries through your browser's site-data controls. Because the app does not keep documents, there is no stored document to delete after a request finishes.",
            )}
          </p>
          <p>
            {t(
              "For privacy questions or a deletion request about deployment logs, use the repository issue tracker:",
            )}{" "}
            <a href="https://github.com/Dutta-Pushpa/Shobai/issues">
              github.com/Dutta-Pushpa/Shobai/issues
            </a>
            .{" "}
            {t(
              "Do not post sensitive documents or personal data in a public issue.",
            )}
          </p>
        </section>

        <section className="settings-form" aria-labelledby="privacy-limits">
          <h2 id="privacy-limits">{t("What this notice does not claim")}</h2>
          <p>
            {t(
              "This is not a legal opinion, a security audit, or a claim of WCAG conformance. The app has not completed a formal privacy review, provider retention-terms review, or live production deployment verification. See the",
            )}{" "}
            <Link href="/reader">{t("reader limitations")}</Link>{" "}
            {t("and the repository documentation for the current verified status.")}
          </p>
        </section>

        <ClarityFeedback context={{ surface: "privacy" }} />
      </div>
    </section>
  );
}
