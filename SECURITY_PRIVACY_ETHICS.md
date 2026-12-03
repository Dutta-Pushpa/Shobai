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
Still open before public
deployment: a live shared rate-limit store, access controls, malware/abuse review
for the hosting environment, and a published privacy notice.

Browser speech is client-side and user-initiated. Depending on the browser and
installed voice, the speech engine may process text locally or through a vendor
network service. When browser speech is used, the app does not send text to its
own server for speech, but it cannot guarantee that the browser's speech
implementation is offline. This must be disclosed before using audio with
sensitive content.

Optional server speech is user-initiated per section chunk. When configured, the
selected extracted text chunk is sent to Azure Speech, and the returned audio is
held in memory for playback without app persistence. The browser never receives
the provider key or arbitrary SSML control. Provider retention, regional
processing, and training terms must be reviewed before use with sensitive content.
Without server configuration, the reader falls back to browser speech. No live
provider, retention-term review, or Bangla listening test has been completed.

The rate limiter trusts `x-forwarded-for`/`x-real-ip`. Deploy behind a proxy that
sets and strips these headers; otherwise a direct client can spoof its identity.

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

Before launch, publish plain-language answers to: what is collected; purpose; what is sent to providers; storage location/access; retention and deletion timing; whether accounts are required; and how to contact the team. For AI adaptation, state that extracted text is sent only after opt-in and identify the provider, model, and retention terms. Do not collect disability labels, sensitive documents, or identity data unless essential and justified. Provide a clear deletion path for saved content. Demo only public or permissioned sample documents; never use real sensitive records without explicit permission.

## Responsible representation

Preferences are not diagnoses. Do not frame accessibility as charity or imply one format fits everyone. BdSL has its own linguistic grammar; captions/transcripts are not BdSL translation. Do not claim automated sign-language recognition, full translation, WCAG conformance, universal Bangla TTS quality, or proven social impact without evidence. The tool is an aid, not a replacement for an educator, professional, or source document. Consequential external actions require explicit user confirmation; the MVP should not execute them.

## Operational checklist before public deployment

- [ ] Threat model and data-flow review completed.
- [ ] Secrets configured in server environment and rotated if ever exposed.
- [ ] Upload allowlist, size/page/time bounds and access controls tested.
- [ ] Shared rate-limit store configured and tested for multi-instance deployment.
- [ ] Browser speech privacy behavior documented for the target devices.
- [ ] Server speech provider retention, residency, and training terms verified;
      live synthesis, cost, and latency measured.
- [ ] Retention/deletion and provider terms documented and verified.
- [ ] AI egress is opt-in, bounded, and disclosed; provider training/retention
      terms are reviewed before enabling it.
- [ ] Rate limits and safe provider-failure behavior in place.
  - [x] Code-level in-memory/shared-store limits and source-preserving provider
        failure states.
  - [ ] Live shared store and live provider outage test.
- [ ] Logs contain no document contents, secrets, or unnecessary personal data.
- [ ] Security tests cover malformed uploads and adversarial document instructions.
- [ ] Privacy notice, contact, and known limitations are visible.
- [ ] Dependency and deployment configuration reviewed.
- [ ] No unsupported certification, accuracy, or impact claims in demo/marketing.
