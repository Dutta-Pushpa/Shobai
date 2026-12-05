import type { Metadata } from "next";
import Link from "next/link";
import { ClarityFeedback } from "@/components/feedback/clarity-feedback";

export const metadata: Metadata = {
  title: "Privacy notice — Shobai",
  description:
    "Plain-language privacy notice for Shobai: what is processed, what is stored, and when optional providers receive text.",
};

export default function PrivacyPage() {
  return (
    <section className="page-shell" aria-labelledby="privacy-title">
      <p className="eyebrow">Plain-language notice</p>
      <h1 id="privacy-title">Privacy notice</h1>
      <p className="lede">
        Shobai is a source-first accessibility tool. This notice describes the
        current build, not a future product or a legal certification. Last
        updated 5 December 2026.
      </p>

      <div className="notice" role="note">
        <strong>Do not upload content you are not allowed to share.</strong>
        <p>
          Processing happens when you submit content. Do not use Shobai for
          confidential records, passwords, financial details, or other sensitive
          material unless you have permission and have reviewed the provider
          disclosures below.
        </p>
      </div>

      <div className="settings-layout">
        <section className="settings-form" aria-labelledby="privacy-collect">
          <h2 id="privacy-collect">What the app receives</h2>
          <p>
            You choose the content: pasted text, a PDF, or a PNG/JPEG image. The
            server also receives ordinary request metadata needed to respond,
            such as a request ID, content type, size, and a client address or
            forwarded address for rate limiting.
          </p>
          <p>
            Shobai has no accounts and does not ask for a name, email address,
            disability label, or other identity information. Do not put personal
            information into pasted text or uploaded files unless you intend to.
          </p>
        </section>

        <section className="settings-form" aria-labelledby="privacy-storage">
          <h2 id="privacy-storage">Storage and retention</h2>
          <ul>
            <li>
              <strong>Documents are not stored by the app.</strong> Extraction
              and optional adaptation run in memory for the request. The app
              does not write uploaded files or extracted text to a database,
              object store, or file system.
            </li>
            <li>
              <strong>Rate-limit keys are short-lived.</strong> The server hashes
              the client key before using it. The default in-memory limiter keeps
              counts for the current process window. If an optional shared
              Upstash Redis store is configured, the hashed key expires after the
              rate-limit window (currently 10 minutes).
            </li>
            <li>
              <strong>Preferences and communication cards stay in your browser.</strong>{" "}
              They use local storage and are not sent to Shobai. Clearing site
              data removes them. Communication cards are user-created; Shobai
              does not save them on the server.
            </li>
            <li>
              <strong>Hosting logs are separate.</strong> The deployment platform
              or reverse proxy may keep standard access logs, including IP
              address and request path. Retention depends on that operator and is
              not controlled by the application code.
            </li>
            <li>
              <strong>Optional clarity feedback is non-identifying.</strong> If
              you choose to submit the optional clarity rating form, only your
              1–5 rating, category, optional short note (up to 500 characters),
              and view metadata (such as mode, language, and status) are sent.
              Submitted document text, filenames, and identity fields are never
              included.
            </li>
          </ul>
        </section>

        <section className="settings-form" aria-labelledby="privacy-providers">
          <h2 id="privacy-providers">Optional external providers</h2>
          <p>
            These features are off unless the server operator configures them.
            The browser never receives provider API keys.
          </p>
          <ul>
            <li>
              <strong>AI adaptation.</strong> If you explicitly tick the
              adaptation option and the server has an OpenAI-compatible provider
              configured, the extracted text for that request is sent to that
              provider. The provider may retain or process it under its own
              terms. The app does not send the original uploaded file or OCR
              image.
            </li>
            <li>
              <strong>Server speech.</strong> If you explicitly request
              server-generated audio and Azure Speech is configured, the selected
              text chunk is sent to Azure Speech. Audio is returned to the
              browser and is not stored by the app.
            </li>
            <li>
              <strong>Browser speech.</strong> Browser speech runs on your device
              through your browser. Depending on the browser and voice, it may
              contact a vendor service. Shobai does not control that behavior.
            </li>
          </ul>
          <p>
            The current public build may have no AI or server-speech provider
            configured. Check the reader status text before using those options.
          </p>
        </section>

        <section className="settings-form" aria-labelledby="privacy-rights">
          <h2 id="privacy-rights">Your choices and deletion</h2>
          <p>
            You can avoid optional AI and server speech by leaving those controls
            off. You can clear browser-stored preferences and custom
            communication cards through your browser&apos;s site-data controls.
            Because the app does not keep documents, there is no stored document
            to delete after a request finishes.
          </p>
          <p>
            For privacy questions or a deletion request about deployment logs,
            use the repository issue tracker:{" "}
            <a href="https://github.com/Dutta-Pushpa/Shobai/issues">
              github.com/Dutta-Pushpa/Shobai/issues
            </a>
            . Do not post sensitive documents or personal data in a public issue.
          </p>
        </section>

        <section className="settings-form" aria-labelledby="privacy-limits">
          <h2 id="privacy-limits">What this notice does not claim</h2>
          <p>
            This is not a legal opinion, a security audit, or a claim of WCAG
            conformance. The app has not completed a formal privacy review,
            provider retention-terms review, or live production deployment
            verification. See the{" "}
            <Link href="/reader">reader limitations</Link> and the repository
            documentation for the current verified status.
          </p>
        </section>

        <ClarityFeedback context={{ surface: "privacy" }} />
      </div>
    </section>
  );
}
