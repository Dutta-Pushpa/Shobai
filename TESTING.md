# Testing Strategy — Shobai

**Status:** Test approach plus recorded local verification from 5 Dec 2026.
Automated checks do not establish WCAG conformance, provider quality, public
deployment readiness, or real-world extraction accuracy. No live AI or speech
provider was called. The opt-in live harness was exercised only through its
skipped/unconfigured path.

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
  cross-origin rejection, optional basic-auth behavior, security headers,
  prompt-injection fixtures, secret exposure checks, retention/deletion, rate
  limits, dependency audit, and log review.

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
| Communication cards | Preset/custom local cards, language filter, confirmation delete, no autoplay, no server send | Automated card/browser tests pass; screen-reader review open |
| Privacy notice | Plain-language processing/storage/provider/contact disclosure is reachable | Browser and axe checks pass; not a legal review |
| Cross-site API request | Rejected before processing with `FORBIDDEN_ORIGIN` | Unit, integration, and live API smoke tests pass |
| Optional private deployment | Basic auth gates app; health stays public; misconfiguration fails closed | Local production check passes; no public deployment |
| Audio transcription | Consent required before Groq; signature/duration/size checks; tighter rate limit; Bangla has no on-device fallback; transcript editable and exportable | Unit + route-level integration tests with mocked Groq pass; no live Groq accuracy run; browser worker not exercised in CI |
| Download outputs | Markdown keeps source and labels AI output; TXT/SRT/VTT transcripts | Unit tests pass |
| Bangla UI coverage | Every `t()` literal in app/components has a Bangla string | `tests/unit/i18n-coverage.test.ts` |
| Unsupported/corrupt/empty/oversized file | Rejected safely with a clear next step | Automated tests pass |
| Provider timeout/rate limit/unavailable | Actionable failure or partial result; no crash or false success | Rate limit, adapter timeout path, invalid output, and no-provider states tested; live provider outage not tested |
| Invalid model JSON/schema | Output is rejected; safe fallback and status appear | Strict AI schema tests reject unknown fields and preserve source |
| Ambiguous table/formula/diagram | Uncertainty is disclosed; system does not invent details | Text adaptation can add uncertainty notes; the opt-in AI image description is labelled and reports uncertainty. Live vision quality not tested. |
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

## Recorded local verification - 5 Dec 2026

**Environment:** Windows, Node.js 24.13.0, npm 11.6.2, Next.js 16.4.6,
production build served with `next start`. Browser checks used headless Chrome
through `playwright-core` 1.65.1; accessibility scans used `axe-core` 4.14.1.

| Command | Result | Scope |
|---|---|---|
| `npm run lint` | Pass | ESLint, all source and test files |
| `npm run typecheck` | Pass | `next typegen` + `tsc --noEmit` |
| `npm test` | Pass | 25 files, 158 tests with a local server; 152 pass and 6 live deployment checks skip without one |
| `npm run build` | Pass | Production build, all routes including `/communication`, `/privacy`, `/api/health`, and Proxy |
| `npm run test:api` | Pass | 39 live endpoint checks against `next start`, including health capability reporting, AI availability, headers, origin rejection, malformed/oversized speech (speech was unconfigured) |
| `npm run test:ui` | Pass | 74 browser checks: keyboard, focus outline, upload, modes, server/browser audio, AI availability, preferences, communication cards, privacy, 320 px reflow, 200% text, WCAG text spacing, forced colors, reduced motion, mocked AI/server-speech UI, axe |
| `npm run eval:live` | Pass (skipped) | Harness ran against `next start`; AI and speech were unconfigured, so no provider call or audio was produced |
| `npm audit` | Pass | 0 vulnerabilities after updating transitive `cross-spawn` to 7.1.2 and `minimatch` to 11.0.10 |
| Basic-auth local production check | Pass | `/api/health` 200 without credentials; `/reader` 401 without and 200 with valid credentials; one-variable misconfiguration 503 |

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
- Communication cards: preset Bangla/English bounds, custom card trimming and
  length limits, invalid/duplicate stored-card filtering, language/query filtering,
  local persistence and reload, confirmation delete, no autoplay, and no server
  request for card text.
- Origin and access control: same-origin and no-Origin requests accepted; a
  different origin and `Origin: null` rejected; `ALLOWED_ORIGINS` and forwarded
  proxy origins accepted; `FORBIDDEN_ORIGIN` mapped to 403; optional basic-auth
  disabled/enabled/misconfigured states, malformed headers, constant-time compare,
  health bypass, and local production 401/200/503 behavior.
- Security headers: CSP, `X-Frame-Options: DENY`, `nosniff`, referrer/permissions
  policies, and absence of HSTS unless explicitly enabled checked through the live
  API smoke test.
- Browser behavior: skip link, visible keyboard focus outline, keyboard
  submission, result focus, alert focus, PDF upload with page references,
  Source/Reading/Cards/Audio-first view switching, arrow-key tab movement, no
  speech autoplay, preference persistence and reset, increased spacing without
  overflow, 375 px and 320 CSS-pixel reflow without horizontal overflow, 44 px
  primary controls, 200% text size without horizontal overflow, a WCAG text-spacing
  override without horizontal overflow, forced-colors emulation without horizontal
  overflow, reduced-motion emulation with shortened transitions/animations,
  communication card add/persist/delete and mobile reflow, privacy navigation,
  explicit AI opt-in, mocked complete-AI status and generated labels, mocked
  server-speech status and voice label, no synthesis before Play, and no console
  errors.
- Automated axe scans of the home, reader result, Reading view, Cards view,
  Audio-first view, server-speech view, forced-colors result, settings,
  communication-card, and privacy pages found no serious or critical WCAG 2.0/2.1
  A/AA violations.

### Not verified

- No manual screen-reader run (NVDA/JAWS/TalkBack/VoiceOver) or formal WCAG audit
  has been recorded. Automated evidence and the remaining manual script are in
  [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md).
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
- No malware scan, WAF/abuse review, or public production deployment has been
  tested. Optional basic auth and security headers were checked only against a
  local production server.
- Communication-card behavior was checked in headless Chromium only; no physical
  mobile device, dedicated AAC assessment, or screen-reader review of the card
  board has been recorded.
- The Git-history secret scan was a pattern search, not a complete credential
  audit or history rewrite. No production environment configuration was audited.

## Live provider comparison harness

`npm run eval:live` sends a small English/Bangla corpus through the real
`/api/extract` adaptation path and, when configured, `/api/speech`. It records
latency, status, required-token presence in source and generated text, generated
test text, audio bytes, and voice headers. Audio and JSON reports go to the ignored
`tests/artifacts/live-evaluation/` directory.

This harness measures transport and source preservation only. It does not score
meaning, pronunciation, usability, or section alignment; those require the human
rubrics in [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md). The unconfigured run
on 5 Dec 2026 made no provider call and produced no audio, so it is not quality
evidence.

## Test corpus and evaluation

Use public or permissioned files only. Include Bangla and English, text and
scanned PDFs, supported images, poor-quality OCR, tables, formulas, large
headings, and adversarial embedded instructions. Record test fixture provenance
and expected extraction/uncertainty. Avoid personal or confidential source
material.

The extraction corpus is documented in
[tests/fixtures/README.md](tests/fixtures/README.md). Most fixtures are synthetic;
one public-domain real English scan is included with provenance. Do not treat one
scan as representative of real-world OCR quality. The live provider corpus is
`tests/fixtures/evaluation/cases.json`; its rubric is in
[PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md).

## Commands and reporting

```bash
npm run lint       # static checks
npm run typecheck  # TypeScript validation
npm test           # unit and integration tests
npm run build      # production build
npm run test:api   # live API smoke test (server must be running)
npm run test:ui    # headless browser smoke test (server must be running)
npm run eval:live  # opt-in live AI/speech corpus (server and providers required for real evidence)
npm audit          # dependency vulnerability check
```

Deployment, origin, basic-auth, and health-check procedures are in
[DEPLOYMENT.md](DEPLOYMENT.md).

Run applicable checks before merging. Add the exact command, date/environment,
pass/fail count, and limitations to release notes. Do not record an unrun test as
passed.

## Recorded local verification - 11 Dec 2026

Checks run on Node 24.13 against a production build (`next start`):

| Check | Result |
|---|---|
| `npm run lint`, `npm run typecheck` | Clean |
| `npm test` | 38 files, 240 tests: all pass with a server running; without one, the 6 live deployment checks skip |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm run check-secrets` | No secrets found |
| `npm run test:ui` | All checks pass, including axe on every view and no console errors |
| `npm run test:api` | All checks pass |

Three outdated checks in the smoke scripts were updated:

- The feedback panel now opens with "Give feedback".
- The file input mode is now labelled "PDF or photo".
- Touch-target measurement now ignores controls that are not rendered.

The permissions-policy check now expects `microphone=(self)`.

New automated coverage:

- Reading level passes through `/api/extract` (JSON and multipart).
- Audio MIME normalisation (`audio/webm;codecs=opus`, `audio/x-wav`, and similar).
- The on-device transcription policy, which is shared by the CSP and `/api/transcribe`.
- Paste and share helpers.
- A test that fails when the Bangla translation is just a copy of the English text.

Manual browser checks:

- Microphone recording, driven by a synthetic stream: the timer runs, a `.webm` file is attached, and the microphone track ends when recording stops.
- Pasting an image switches to file input.
- Copy works.
- Share is hidden where the Web Share API is missing.
- Reduce motion toggles `data-motion`.
- No horizontal overflow on any page at 375 px.
