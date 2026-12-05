# Shobai (সবাই)

**One world. Different ways to access it.**

Shobai is an adaptive accessibility web application that turns supported digital content into alternative presentations chosen by each person. A user provides text, a supported PDF, or an image; the product keeps extracted source text separate from generated adaptations and reports what it could not read.

> **Repository status (Dec 2026):** All planned phases (0–4, the Phase 5 server-speech code path, the selected Phase 7 P1 communication cards, code-level Phase 8 security/deployment controls, and P0–P3 hardening) are implemented. The app extracts pasted text, text-layer PDFs, scanned PDF pages, and PNG/JPEG images (English and Bangla OCR), preserves page/section references, validates output at runtime, and reports warnings. Reading, Cards, and Audio-first views are implemented. When the user explicitly opts in **and** a server-side OpenAI-compatible provider is configured, the app can generate simplified text, key points, and definitions; otherwise it keeps source-preserving/source-derived views. Audio-first uses an optional Azure server voice when `TTS_*` variables are configured, and otherwise falls back to browser speech. Communication cards add local-only quick phrases with optional browser read-aloud. Cross-site POST requests are rejected, a privacy notice is served at `/privacy`, and optional basic auth/security headers are configured. No live AI or TTS provider is configured or quality-validated here, so AI image descriptions remain **not** implemented and Bangla voice quality remains unverified. No public deployment, live shared rate-limit store, malware scan, or manual screen-reader/device review has been completed. Automated accessibility checks cover keyboard focus, reflow, spacing, forced colors, reduced motion, communication cards, privacy, and axe. No control pretends otherwise.

## What works

| Input | Behavior | Limits |
|---|---|---|
| Pasted text | Paragraph and heading detection; `text:N` references | 60,000 characters / 2 MB |
| Text-layer PDF | Per-page extraction; `page:N` references; empty-page warnings | 10 MB, 50 pages |
| Scanned PDF | Empty image pages are rendered and OCR'd; `page:N` references; OCR warnings | 10 MB, 50 pages; up to 10 OCR'd pages |
| PNG / JPEG | Tesseract OCR; `image:N` reference; partial status and confidence notes | 10 MB, 30 MP |

Failure paths are explicit: unsupported types, extension/MIME mismatch, empty or oversized input, corrupt PDFs, password-protected PDFs, too many pages, scans with no readable text, OCR failure, timeouts, and rate limits.

**Content views:** The result can be inspected as Source, Reading, Cards, and Audio-first. Reading and Cards use validated AI-generated fields when adaptation succeeds and fall back to source-preserving/source-derived content otherwise. The original text and source references stay visible, and generated fields are labelled separately. AI adaptation is off by default and requires both an explicit user opt-in and server-side provider configuration. Audio-first sends one section chunk at a time to the optional server speech endpoint after a user action, with a visible transcript. If server speech is not configured or fails, browser speech remains available where the device has a matching voice. Nothing autoplays.

**Communication cards (selected Phase 7 P1):** `/communication` offers preset English and Bangla phrases plus up to 40 user-created cards (120 characters each). Cards are stored only in this browser's `localStorage`; custom text is never sent to the Shobai server. Read-aloud is optional browser speech and never autoplays. Missing voices are disclosed. The page states that this is not a medical device, a complete AAC system, speech-to-text, or sign-language translation. It is not speech-to-text, voice navigation, editable captions, reviewed BdSL content, or history/download.

**Optional AI text adaptation:** With `AI_API_URL`, `AI_API_KEY`, and `AI_MODEL` set on the server, the reader offers an off-by-default "Generate AI adaptations" checkbox. The endpoint returns `not_configured` without those values and keeps the source safe on provider failure. Generated fields are runtime-validated, labelled, and merged only into matching sections; the provider cannot overwrite source text, headings, references, or extraction warnings. A numeric-token check adds an uncertainty note when generated output drops a source number (now covering simplified text, key points, and definitions). See [API.md](API.md) and [AI_SPEC.md](AI_SPEC.md).

**Optional server speech:** With `TTS_PROVIDER=azure`, `TTS_API_KEY`, and `TTS_REGION` set on the server, the reader fetches a configured Azure voice one 4,000-character section chunk at a time. `TTS_VOICE_BN` defaults to `bn-BD-NabanitaNeural`, and `TTS_VOICE_EN` defaults to `en-US-JennyNeural`. The adapter builds escaped SSML, never accepts client SSML, returns audio directly, and does not store it. Without configuration, the API reports speech as not configured and the reader labels browser speech as the fallback. No live Azure call, Bangla listening test, latency/cost measurement, or retention-term review has been completed in this repository.

**Not implemented:** AI image descriptions, speech input/speech-to-text, voice navigation, editable captions, reviewed BdSL learning resources, accounts, server document storage, and history/download. AI text adaptation and server speech are implemented but not quality-validated against live providers in this repository.

## Product principle

**Information should adapt to the person—not force the person to adapt to the information.**

Shobai prioritizes usable core workflows, user control, source traceability, and transparent uncertainty. It is not a diagnostic tool, an accessibility certification, or a replacement for a teacher, professional, or original source.
## Technology

- Next.js 16 App Router, React 19, TypeScript
- `zod` runtime schemas for input and output
- `unpdf` (PDF.js) for text-layer PDF extraction and scanned-page rendering
- `@napi-rs/canvas` for rendering scanned PDF pages before OCR
- `tesseract.js` with bundled English and Bangla language data for OCR
- `vitest` for unit and integration tests
- `playwright-core` + `axe-core` for the browser smoke test
- Server-only route handlers at `POST /api/extract`, `/api/speech`, `/api/health`, and `POST /api/admin/rate-limit` (admin, basic-auth gated); extraction works without AI or speech keys
- Origin allowlisting plus optional HTTP Basic authentication (`proxy.ts`) and security headers/CSP from `next.config.ts`
- Optional CSP report-only header via `CSP_REPORT_URI` for production violation monitoring
- Optional server-only OpenAI-compatible provider for AI text adaptation
- Optional Azure Speech text-to-speech adapter for server-generated section audio
- Optional Upstash Redis REST for shared rate limiting across instances
- Local-only communication cards with optional browser speech; no server storage
- PWA manifest (`/manifest.json`) for installable offline-aware access
- Tesseract worker lifecycle cleanup on process exit to prevent memory leaks
- Secret-scanning script (`scripts/check-secrets.mjs`) to detect accidental credential commits

## Getting started

Prerequisites: Node.js 20.9+ (verified on Node 24.13.0) and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. No AI or speech key is required for extraction, source-preserving views, or browser speech. To enable optional AI adaptation, set `AI_API_URL`, `AI_API_KEY`, and `AI_MODEL` in `.env.local`; the reader checkbox still defaults to off. To enable optional server speech, set `TTS_PROVIDER=azure`, `TTS_API_KEY`, and `TTS_REGION`; optional `TTS_VOICE_BN`, `TTS_VOICE_EN`, and `TTS_ENDPOINT` override the defaults. For a private deployment, set both `SHOBAI_BASIC_AUTH_USER` and `SHOBAI_BASIC_AUTH_PASSWORD`; setting only one fails closed. Set `ALLOWED_ORIGINS` when a proxy hides the public origin, and `ENABLE_HSTS=on` only after HTTPS is enforced. Set `CSP_REPORT_URI` to a reporting endpoint to enable CSP report-only monitoring. Do not put real credentials in `.env.example`, source control, client components, or browser-visible variables. See [DEPLOYMENT.md](DEPLOYMENT.md).
### Checks

```bash
npm run lint       # ESLint
npm run typecheck  # next typegen + tsc
npm test           # 136 unit/integration tests
npm run build      # production build
node scripts/check-secrets.mjs  # scan for accidental secrets before deployment
```

Browser and API smoke tests require a running build:

```bash
npm run build
npm run start
npm run test:api   # 34 live endpoint checks, including health, headers, origin, malformed/oversized speech
npm run test:ui    # 60 keyboard, focus, mobile, 320 px/text-spacing reflow, forced-colors, reduced-motion, communication/privacy, AI/server-speech UI, and axe checks
npm run eval:live  # opt-in live AI/speech corpus; records skipped paths and writes local reports/audio
```

`npm audit` currently reports 0 vulnerabilities. The optional basic-auth proxy was checked against a local production server: health was public, `/reader` returned 401 without credentials and 200 with valid credentials, and a one-variable misconfiguration returned 503 without rendering the app.

`eval:live` requires configured AI/TTS providers for a meaningful run. Without them it still reports the skipped paths; use `-- --require-live` to make missing configuration fail. See [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md). The automated accessibility evidence and remaining manual checks are recorded in [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md).

`npm run fixtures:generate` rebuilds the test fixtures (requires the `pdf-lib` dev dependency; `@napi-rs/canvas` is also a runtime dependency). Fixtures are committed so the tests do not depend on installed fonts.
## Repository map

```text
app/
  api/extract/route.ts     POST /api/extract (Node runtime)
  api/speech/route.ts      GET status / POST section speech (Node runtime)
  api/health/route.ts      GET bounded health response (Node runtime)
  api/admin/rate-limit/route.ts  POST admin rate-limit reset (basic-auth gated)
  reader/                  input form, extraction result, reader page
  settings/                preference page
  communication/           local communication card board
  privacy/                 plain-language privacy notice
  layout.tsx, page.tsx     shell, navigation, landing page
proxy.ts                    optional basic auth and health bypass
components/
  preferences-provider.tsx localStorage-backed preference context (syncs <html lang>)
  communication/           local card board and browser speech controls
  reader/                  result presentation, source views, server/browser speech
  settings/                preference controls
lib/
  ai/                      optional server-only adaptation provider and merge logic
  api/                     request parsing, speech/extract handlers, response mapping
  communication/           card bounds, validation, defaults, and local serialization
  processing/              text, PDF, OCR, language, readability, speech chunking
  security/                origin checks, optional basic auth, upload sniffing, limits, rate limiting, audit helpers
  tts/                     optional server-only Azure speech adapter
  validation/              zod input, output, adaptation, speech, and preference schemas
  config.ts, errors.ts     shared limits and safe error mapping
types/                     domain, speech, and API types
tests/
  unit/                    validators, extraction helpers, rate limits, AI/TTS adapters, security audit
  integration/             PDF, OCR, speech, route-handler, and deployment smoke tests
  fixtures/                test PDF/PNG/JPEG files, including one real scan
scripts/
  generate-fixtures.mjs    fixture generator
  smoke-api.mjs            live API smoke test
  smoke-ui.mjs             headless keyboard/mobile/axe smoke test
  evaluate-live.mjs        opt-in live AI/speech corpus and local report
  check-secrets.mjs        scan repository for accidental secret exposure
public/
  manifest.json            PWA manifest for installable access
```
## Documentation

- [API.md](API.md) — extraction/adaptation/speech contract, limits, errors, and privacy behavior.
- [PRD.md](PRD.md) — users, requirements, non-goals, and acceptance criteria.
- [PLAN.md](PLAN.md) — sequenced work and verified progress.
- [ARCHITECTURE.md](ARCHITECTURE.md) — system boundaries and data flow.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — accessible interaction and visual rules.
- [AI_SPEC.md](AI_SPEC.md) — safe, validated AI transformation behavior.
- [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md) — privacy and safety baseline.
- [DEPLOYMENT.md](DEPLOYMENT.md) — runtime, environment, proxy/auth, headers, health, retention, and release checklist.
- [TESTING.md](TESTING.md) — test plan and recorded local results.
- [RESEARCH.md](RESEARCH.md) — assumptions, extraction evidence, and open questions.
- [PROVIDER_REVIEW.md](PROVIDER_REVIEW.md) - desk review of AI and Bangla TTS providers; no quality claim.
- [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md) - opt-in live comparison protocol, corpus, rubrics, and results template.
- [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md) - automated accessibility evidence and the remaining manual audit script.
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md) - truthful demonstration outline.
- [AGENT.md](AGENT.md) and [SKILL.md](SKILL.md) — contributor and coding-agent rules.
## Current limitations

- AI text adaptation is implemented only for an OpenAI-compatible provider and is off unless the user opts in and the server is configured. No live provider was available for quality, latency, cost, or retention-term validation. AI image descriptions are not implemented. Reading and Cards fall back to source-preserving/source-derived content when adaptation is unavailable.
- Server speech is implemented for Azure but has not been exercised against a live account or a Bangla listening panel. Voice names come from Microsoft's published list; pronunciation, latency, cost, regional availability, and retention terms remain unverified. Without configuration or on provider failure, Audio-first falls back to browser speech and keeps the transcript.
- Scanned PDF OCR is capped at 10 pages per request; longer scans return a partial result with a warning. Each rendered scan page is capped at 8 MP to bound memory, and the 25-second timeout still applies.
- OCR was tested on synthetic images, a synthetic scanned PDF, and one public-domain real English scan through the scanned-PDF path. Bangla OCR was tested only on a synthetic image. Handwriting, tables, formulas, and low-quality photos remain untested.
- The 25-second timeout stops the response, but a parser or OCR worker may finish in the background.
- The rate limiter is in-memory and per process by default. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to use a shared store; if that store is unreachable, the limiter falls back to the per-process bucket. Client identity is read from `x-forwarded-for`/`x-real-ip`, so a trusted proxy must set those headers. An admin endpoint (`POST /api/admin/rate-limit`, basic-auth gated) can reset in-memory limits.
- Browser speech depends on voices installed on the device. Bangla voice availability and pronunciation have not been validated, and some browser voices may use a network service. Server speech avoids that dependency only when a provider is configured, and its quality is still unverified.
- No accounts, server-side document persistence, history, or downloads exist. Content is processed in memory and is not stored by Shobai. Browser preferences and custom communication cards persist in `localStorage` until site data is cleared. Optional AI adaptation sends extracted text to the configured provider; its retention terms must be reviewed separately.
- Communication cards are a local quick-phrase aid, not a medical device, complete AAC system, speech-to-text, or sign-language translation. Custom card text is not sent to Shobai. Browser read-aloud depends on installed voices, and Bangla browser voice availability/pronunciation is unverified.
- The optional basic-auth proxy and origin allowlist are application-level controls. No live shared rate-limit store, WAF, malware scanner, public deployment, or formal penetration test has been verified. See [DEPLOYMENT.md](DEPLOYMENT.md).
- Automated axe checks found no serious or critical WCAG violations on the tested pages, including source views, a mocked complete-AI result, communication cards, the privacy notice, and a mocked server-audio view. Focus visibility, 200% text size, a WCAG text-spacing override, 320 CSS-pixel reflow, forced-colors emulation, reduced-motion emulation, and 44 px mobile controls passed. No manual screen-reader, physical-device, live-voice, or formal WCAG audit has been completed; see [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md).
- Bangla OCR quality has not been established beyond the synthetic fixture; only one public-domain real English scan has been tested.
## Project and competition context

The proposal targets the TechArenaX Vibe Coding Challenge — Season 01, theme **Empower People**, with Accessibility & Digital Inclusion as the primary category. Public TechArenaX posts accessed 27 Nov 2026 confirm that Season 01 is fully online and open to everyone, solo or duo (maximum 2 members), with a BDT 100 per-team registration fee, registration by **5 December 2026, 11:59 PM Bangladesh time (UTC+6)**, and project submission on **7–10 December 2026 (UTC+6)**. The posts also describe 3 themes and 9 categories. Confirm the theme/category labels, rules, prize details, and submission requirements with the organizers before relying on them.

Team members and roles are not recorded in this repository; they must be supplied before submission. The pitch is: **Shobai makes digital information adapt to people—not the other way around.**

## Contributing

Read [AGENT.md](AGENT.md), [SKILL.md](SKILL.md), and the relevant design, security, AI, and testing documents before implementation. Keep pull requests focused on a complete workflow, include tests, preserve source/adaptation distinctions, document unsupported cases, and never claim a capability that has not been verified. Run `node scripts/check-secrets.mjs` before any deployment commit to confirm no credentials are present in the repository.