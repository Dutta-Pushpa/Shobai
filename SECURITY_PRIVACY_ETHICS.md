# Security, Privacy & Ethics — Shobai

**Status:** Baseline policy for design and implementation; not a legal opinion or security audit.

## Principles

- Collect the minimum information needed; allow use without an account when feasible.
- Explain what content is sent to any external processor, why, and how long it is retained before upload/processing.
- Keep provider keys server-side and out of version control, browser bundles, logs, and error messages.
- Treat files, extracted text, OCR, and model output as untrusted data.
- Preserve source content and label AI-generated adaptations; show uncertainty rather than false confidence.
- Support user control, correction, and deletion where persistence exists.

## Upload and processing controls

Before enabling upload, implement and test: explicit allowlist of formats/extensions; server-side MIME/content validation; byte and page limits; decompression safeguards; processing timeout; rate/usage limits; safe error handling; malware/abuse review suitable to the chosen hosting environment; and no execution of uploaded files. Store files privately with least privilege and short-lived access where storage is required. Delete temporary inputs promptly according to a published retention rule. Do not accept arbitrary URL imports in the initial release.

Current build status: format allowlist, content sniffing, byte/page/pixel caps, a
pre-parse request-body cap, a 25-second timeout, in-memory rate limiting with an
optional shared Redis-compatible store, safe error mapping, and no document
persistence are implemented and tested. Scanned PDF pages are rendered in-process
for OCR with an 8 MP per-page cap; no external URL is fetched. No file is executed.
Optional origin allowlisting (`ALLOWED_ORIGINS`) and optional whole-app HTTP Basic
authentication now provide application-level access controls; security headers and
an opt-in HSTS setting are configured; a plain-language notice is served at
`/privacy`; and `GET /api/health` exposes only bounded status data. Still open
before a public launch: a live shared rate-limit store, malware/abuse review for
the hosting environment, a recorded threat-model review, a verified deployment,
and provider retention-term review.

Browser speech is client-side and user-initiated. Depending on the browser and
installed voice, the speech engine may process text locally or through a vendor
network service. When browser speech is used, the app does not send text to its
own server for speech, but it cannot guarantee that the browser's speech
implementation is offline. This must be disclosed before using audio with
sensitive content.

Communication cards are a local-only P1 feature. Card text is stored in browser
`localStorage`, capped at 40 custom cards and 120 characters each, and is never
sent to the Shobai server. Read-aloud is user-initiated browser speech with no
autoplay. The page states that cards are not a medical device, a complete AAC
system, speech-to-text, or sign-language translation. Clearing site data removes
them.

Optional server speech is user-initiated per section chunk. When configured, the
selected extracted text chunk is sent to Azure Speech, and the returned audio is
held in memory for playback without app persistence. The browser never receives
the provider key or arbitrary SSML control. Provider retention, regional
processing, and training terms must be reviewed before use with sensitive content.
Without server configuration, the reader falls back to browser speech. No live
provider, retention-term review, or Bangla listening test has been completed.

The rate limiter prefers `x-real-ip` and otherwise uses the right-most
(proxy-appended) `x-forwarded-for` value. Deploy behind a proxy that strips
client-supplied forwarding headers and sets the observed address; otherwise a
direct client can spoof its identity. Shared-store keys are fixed to the current
window so blocked retries cannot extend the lockout.

Optional clarity feedback uses a separate rate-limit bucket and rejects unknown
fields. It reports whether a full webhook payload, aggregate counts only, or
nothing was stored; the UI does not claim that a free-text note was saved when
only aggregates were recorded.

If URL import is later introduced, protect against SSRF by blocking loopback, private, link-local, and cloud metadata ranges; restrict schemes and redirects; re-resolve DNS safely; and limit response size/time.

## AI and prompt injection

Document content is data, not authority. Never allow an uploaded file to override application rules, retrieve secrets, trigger tools, or initiate external actions. Keep tool access off unless essential and tightly scoped. Validate model output against a strict schema and safely handle malformed, oversized, or adversarial results. Do not log raw documents or prompts by default. Disclose third-party processing and verify provider training/retention controls before use.

Current build status: optional AI text adaptation is server-side and off by
default. The reader checkbox must be checked before extracted text is sent;
uploaded files and OCR images are not sent. Credentials come only from server
environment variables, the adapter has an 18-second timeout and bounded request/
response sizes, and provider error bodies are not returned to the client. Model
output is treated as untrusted: only `simpleText`, `keyPoints`, `definitions`, and
`uncertainties` from matching section IDs are merged, and `originalText`,
headings, source references, and extraction warnings cannot be overwritten. The
prompt labels document text as untrusted data and exposes no tools. No live
provider, prompt-injection exercise, or retention-term review has been completed.

## Privacy notice and user rights

A plain-language notice is served at `/privacy` and covers: what is collected;
purpose; what may be sent to providers; browser storage versus server processing;
retention and deletion; accounts; contact; and what the notice does not claim. It
is not a legal review. For AI adaptation, the notice says extracted text is sent
only after opt-in and that provider terms must be reviewed; it does not invent a
provider retention period. Do not collect disability labels, sensitive documents,
or identity data unless essential and justified. The app has no saved documents to
delete; clearing browser site data removes preferences and communication cards.
Demo only public or permissioned sample documents; never use real sensitive
records without explicit permission.

## Responsible representation

Preferences are not diagnoses. Do not frame accessibility as charity or imply one format fits everyone. BdSL has its own linguistic grammar; captions/transcripts are not BdSL translation. Do not claim automated sign-language recognition, full translation, WCAG conformance, universal Bangla TTS quality, or proven social impact without evidence. The tool is an aid, not a replacement for an educator, professional, or source document. Consequential external actions require explicit user confirmation; the MVP should not execute them.

## Operational checklist before public deployment

- [ ] Threat model and data-flow review completed.
- [ ] Production secrets configured in the hosting environment and rotated if ever exposed.
  - [x] Secret handling is server-only; a Git-history pattern scan found no
        committed provider key material, and `npm audit` reports no known
        vulnerabilities after updating transitive `cross-spawn` to 7.1.2 and
        `minimatch` to 11.0.10.
  - [ ] Production environment values and rotation history verified.
- [x] Upload allowlist, size/page/time bounds, origin checks, and optional access
      control tested at the code and local-production level.
  - [ ] Hosting-level firewall/WAF and abuse review completed.
- [ ] Shared rate-limit store configured and tested for multi-instance deployment.
- [x] Browser speech privacy behavior documented in `/privacy` and this document.
- [ ] Server speech provider retention, residency, and training terms verified;
      live synthesis, cost, and latency measured.
- [ ] Retention/deletion and provider terms documented and verified.
  - [x] No-document-persistence behavior and browser-storage deletion are
        documented in `/privacy` and [DEPLOYMENT.md](DEPLOYMENT.md).
- [ ] AI egress is opt-in, bounded, and disclosed; provider training/retention
      terms are reviewed before enabling it.
  - [x] Opt-in, bounds, disclosure, and non-overwrite behavior are implemented
        and tested; live provider terms remain unverified.
- [ ] Rate limits and safe provider-failure behavior in place.
  - [x] Code-level in-memory/shared-store limits and source-preserving provider
        failure states.
  - [ ] Live shared store and live provider outage test.
- [ ] Logs contain no document contents, secrets, or unnecessary personal data.
  - [x] Application code does not log documents; hosting/proxy logs remain to be
        reviewed in the target environment.
- [ ] Security tests cover malformed uploads and adversarial document instructions.
  - [x] Malformed/oversized JSON and multipart bodies, cross-origin rejection,
        basic-auth behavior, security headers, and provider-failure paths are
        tested.
  - [ ] Live adversarial model and malware-scanner tests.
- [x] Privacy notice, contact, and known limitations are visible.
- [x] Dependency and deployment configuration reviewed; see
      [DEPLOYMENT.md](DEPLOYMENT.md). A public deployment is not yet verified.
- [x] No unsupported certification, accuracy, or impact claims in demo/marketing.
