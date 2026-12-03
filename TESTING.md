# Testing Strategy — Shobai

**Status:** Test approach plus recorded local verification from 3 Dec 2026.
Automated checks do not establish WCAG conformance, provider quality, or
real-world extraction accuracy. No live AI or speech provider was called.

## Test layers

- **Unit:** validators, preference logic, output formatting, source-reference
  handling, safe error mapping, upload sniffing, rate limiting, and individual
  extraction utilities.
- **Integration:** supported text/PDF/image through extraction, schema
  validation, report generation, and provider outage paths. Mock external
  services for deterministic tests; maintain separate opt-in provider smoke
  tests.
- **End-to-end:** guest journey from input through extraction on desktop/mobile
  and a clean browser session.
- **Accessibility:** automated semantic/contrast checks plus manual keyboard,
  zoom/reflow, and screen-reader workflow tests.
- **Security/privacy:** malformed and oversized input, type spoofing,
  prompt-injection fixtures, secret exposure checks, retention/deletion, rate
  limits, and log review.

## Functional matrix

| Scenario | Expected result | Current status |
|---|---|---|
| Paste Bangla or English text | Result follows chosen language; source remains distinguishable | Automated tests pass |
| Supported text PDF | Extracted sections and source/page references are shown | Automated tests pass |
| Scanned PDF | Image-only pages are OCR'd up to the cap; references and OCR warnings are shown | Automated tests pass on synthetic scans and one public-domain real English scan |
| Supported image | OCR text is labelled machine-generated; uncertainty is shown if needed | Automated tests pass on synthetic images |
| Switch among source views | Same processed source appears in distinct Reading, Cards, and Audio-first structures | Implemented and covered by browser smoke test, including a mocked complete-AI result |
| Optional AI adaptation | Validated generated fields appear only when requested and configured; source remains intact | Unit/integration tests pass; no live provider quality run |
| Audio mode | Transcript is available; controls work by keyboard; no autoplay | Optional Azure server speech and browser fallback implemented; deterministic API/provider tests and browser no-autoplay/server-status checks pass; no live voice-quality or latency validation |
| Change preferences | Presentation updates without requiring disability labels | Browser smoke test passes |
| Unsupported/corrupt/empty/oversized file | Rejected safely with a clear next step | Automated tests pass |
| Provider timeout/rate limit/unavailable | Actionable failure or partial result; no crash or false success | Rate limit, adapter timeout path, invalid output, and no-provider states tested; live provider outage not tested |
| Invalid model JSON/schema | Output is rejected; safe fallback and status appear | Strict AI schema tests reject unknown fields and preserve source |
| Ambiguous table/formula/diagram | Uncertainty is disclosed; system does not invent details | Text adaptation can add uncertainty notes; AI image descriptions are not implemented |
| Prompt injection in file | Treated as content only; no policy override or external action | Prompt labels content as untrusted and offers no tools; no live adversarial model test |
| Keyboard-only core task | All inputs/actions work with visible focus and logical order | Headless Chrome smoke test passes |
| Screen reader core task | Headings, labels, progress, errors, mode state, and controls are announced | Not manually tested |

## Accessibility review checklist

- [ ] Semantic landmarks and heading hierarchy.
- [ ] Labels, instructions, and errors programmatically associated.
- [ ] Visible focus and logical focus order for keyboard-only operation.
- [ ] Status updates announced without unexpectedly moving focus.
- [ ] Text zoom/reflow without loss; no color-only meaning.
- [ ] Contrast checked for text, controls, focus, and status states.
- [ ] Reduced motion respected; no audio autoplay.
- [ ] Audio controls and mode switch verified with keyboard and screen reader.
- [ ] Mobile touch targets and layout usable.

Automated scans do not establish WCAG conformance. Record browser, assistive
technology, method, sample size, findings, and unresolved issues. Do not state
conformance without a qualified audit.

## Recorded local verification — 3 Dec 2026

**Environment:** Windows, Node.js 24.13.0, npm 11.6.2, Next.js 16.4.6,
production build served with `next start`. Browser checks used headless Chrome
through `playwright-core` 1.65.1; accessibility scans used `axe-core` 4.14.1.

| Command | Result | Scope |
|---|---|---|
| `npm run lint` | Pass | ESLint, all source and test files |
| `npm run typecheck` | Pass | `next typegen` + `tsc --noEmit` |
| `npm test` | Pass | 17 files, 101 tests |
| `npm run build` | Pass | Production build, all routes |
| `npm run test:api` | Pass | 25 live endpoint checks against `next start` (speech was unconfigured) |
| `npm run test:ui` | Pass | 44 browser checks: keyboard, focus, upload, modes, server/browser audio, preferences, mobile reflow, 200% text, forced colors, reduced motion, mocked AI/server-speech UI, axe |

### What the automated checks covered

- Text extraction: headings, paragraphs, `text:N` references, Bangla/English
  detection, language-mismatch warnings, character limits, section truncation.
- PDF extraction: two-page text PDF with `page:N` references, partial PDF with an
  empty page, synthetic scanned PDF OCR with OCR warnings, blank scan (`NO_TEXT`
  after OCR), a public-domain real English scan through the scanned-PDF path,
  encrypted PDF (`ENCRYPTED_PDF`), corrupt PDF (`CORRUPT_FILE`), and a 51-page PDF
  (`TOO_MANY_PAGES`).
- Image extraction: synthetic English PNG and Bangla PNG through Tesseract;
  machine-OCR warning and `partial` status.
- Upload safety: magic-byte sniffing for PDF/PNG/JPEG, extension/MIME mismatch,
  unsupported extensions, empty files, byte limit, pixel limit, filename
  sanitization, and a pre-parse body cap when `content-length` is absent.
- API behavior: JSON and multipart requests, request IDs, `no-store`, empty and
  oversized text, malformed JSON, unsupported content type, scanned/blank/encrypted/
  corrupt/oversized PDFs, rate limiting, `retry-after`, and JSON/multipart `adapt`
  handling with source-only fallback and invalid-flag rejection.
- Timeout behavior: a deliberately stalled PDF extraction is rejected as
  `TIMEOUT` with the safe error contract; a live OCR timeout was not run.
- OCR render bounds: ordinary pages keep the 1600 px render width, an extreme
  aspect ratio is reduced to stay within the 8 MP decoded-page cap, and invalid
  dimensions fall back safely.
- Rate-limit store: in-memory windows, per-client buckets, mocked shared-store
  command shape, and fallback when the shared store fails.
- AI adaptation: disabled, not-configured, complete, partial, invalid-output, and
  provider-failure paths; source text and references remain unchanged; unknown and
  duplicate section IDs are handled; numeric omissions add uncertainty notes;
  the provider adapter sends server-side auth/model fields, parses fenced JSON,
  rejects failed HTTP responses, and does not leak the provider body.
- Server speech: not-configured status and error, malformed/oversized requests,
  valid audio response headers/bytes, configured voice selection, escaped SSML,
  HTTPS-only custom endpoint, provider failure without leaking the provider body,
  Bangla/English chunk splitting at sentence and word boundaries, and no synthesis
  before a user action in the browser.
- Browser behavior: skip link and focus transfer, keyboard submission, result
  focus, alert focus, PDF upload with page references, Source/Reading/Cards/
  Audio-first view switching, arrow-key tab movement, no speech autoplay,
  preference persistence and reset, 375 px reflow without horizontal overflow,
  44 px primary controls, 200% text size without horizontal overflow, forced-colors
  emulation without horizontal overflow, reduced-motion emulation with shortened
  transitions/animations, explicit AI opt-in, mocked complete-AI status and
  generated labels, mocked server-speech status and voice label, no synthesis
  before Play, and no console errors.
- Automated axe scans of the home, reader result, Reading view, Cards view,
  Audio-first view, server-speech view, forced-colors result, and settings pages
  found no serious or critical WCAG 2.0/2.1 A/AA violations.

### Not verified

- No manual screen-reader run (NVDA/JAWS/TalkBack/VoiceOver) has been recorded.
- Only one public-domain real English scan has been tested. No Bangla real scans,
  handwriting, tables, formulas, low-quality photos, or adversarial documents have
  been tested. Most fixtures are synthetic.
- No manual forced-colors mode, manual reduced-motion inspection, or physical
  mobile-device test has been recorded; text zoom, forced colors, and reduced
  motion were checked by emulation in headless Chromium only.
- No live AI/TTS provider, cost, retention-term, or Bangla speech-quality
  evaluation has been performed. AI and server-speech UI were tested with mocked
  responses, not real providers. Browser speech availability depends on installed
  voices. Live server speech latency, audio/section synchronization, names/numbers,
  dialect variation, and human listening review remain unverified.
- The shared rate-limit store was tested with a mocked HTTP response, not a live
  Upstash/Redis instance.
- No malware scan, private storage, or production deployment has been tested.

## Test corpus and evaluation

Use public or permissioned files only. Include Bangla and English, text and
scanned PDFs, supported images, poor-quality OCR, tables, formulas, large
headings, and adversarial embedded instructions. Record test fixture provenance
and expected extraction/uncertainty. Avoid personal or confidential source
material.

The current corpus is documented in
[tests/fixtures/README.md](tests/fixtures/README.md). Most fixtures are synthetic;
one public-domain real English scan is included with provenance. Do not treat one
scan as representative of real-world OCR quality.

## Commands and reporting

```bash
npm run lint       # static checks
npm run typecheck  # TypeScript validation
npm test           # unit and integration tests
npm run build      # production build
npm run test:api   # live API smoke test (server must be running)
npm run test:ui    # headless browser smoke test (server must be running)
```

Run applicable checks before merging. Add the exact command, date/environment,
pass/fail count, and limitations to release notes. Do not record an unrun test as
passed.
