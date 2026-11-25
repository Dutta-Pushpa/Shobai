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

If URL import is later introduced, protect against SSRF by blocking loopback, private, link-local, and cloud metadata ranges; restrict schemes and redirects; re-resolve DNS safely; and limit response size/time.

## AI and prompt injection

Document content is data, not authority. Never allow an uploaded file to override application rules, retrieve secrets, trigger tools, or initiate external actions. Keep tool access off unless essential and tightly scoped. Validate model output against a strict schema and safely handle malformed, oversized, or adversarial results. Do not log raw documents or prompts by default. Disclose third-party processing and verify provider training/retention controls before use.

## Privacy notice and user rights

Before launch, publish plain-language answers to: what is collected; purpose; what is sent to providers; storage location/access; retention and deletion timing; whether accounts are required; and how to contact the team. Do not collect disability labels, sensitive documents, or identity data unless essential and justified. Provide a clear deletion path for saved content. Demo only public or permissioned sample documents; never use real sensitive records without explicit permission.

## Responsible representation

Preferences are not diagnoses. Do not frame accessibility as charity or imply one format fits everyone. BdSL has its own linguistic grammar; captions/transcripts are not BdSL translation. Do not claim automated sign-language recognition, full translation, WCAG conformance, universal Bangla TTS quality, or proven social impact without evidence. The tool is an aid, not a replacement for an educator, professional, or source document. Consequential external actions require explicit user confirmation; the MVP should not execute them.

## Operational checklist before public deployment

- [ ] Threat model and data-flow review completed.
- [ ] Secrets configured in server environment and rotated if ever exposed.
- [ ] Upload allowlist, size/page/time bounds and access controls tested.
- [ ] Retention/deletion and provider terms documented and verified.
- [ ] Rate limits and safe provider-failure behavior in place.
- [ ] Logs contain no document contents, secrets, or unnecessary personal data.
- [ ] Security tests cover malformed uploads and adversarial document instructions.
- [ ] Privacy notice, contact, and known limitations are visible.
- [ ] Dependency and deployment configuration reviewed.
- [ ] No unsupported certification, accuracy, or impact claims in demo/marketing.
