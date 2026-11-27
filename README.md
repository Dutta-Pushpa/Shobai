# Shobai (সবাই)

**One world. Different ways to access it.**

Shobai is an adaptive accessibility web application that turns supported digital
content into alternative presentations chosen by each person. A user provides
text, a supported PDF, or an image; the product keeps extracted source text
separate from generated adaptations and reports what it could not read.

> **Repository status (27 Nov 2026):** Phase 0 scope decisions and Phases 1–2
> are implemented for source extraction. A provider desk review is documented,
> but empirical quality/terms validation and team confirmation remain open. The app
> extracts pasted text, text-layer PDFs, scanned PDF pages, and PNG/JPEG images
> (English and Bangla OCR), preserves page/section references, validates output at
> runtime, and reports warnings. Source-preserving Reading, source-derived Cards,
> and browser-speech Audio-first views are implemented. AI simplification, AI key
> points/definitions, AI image descriptions, and validated server-side Bangla
> speech are **not** implemented. No control pretends otherwise.

## What works

| Input | Behavior | Limits |
|---|---|---|
| Pasted text | Paragraph and heading detection; `text:N` references | 60,000 characters / 2 MB |
| Text-layer PDF | Per-page extraction; `page:N` references; empty-page warnings | 10 MB, 50 pages |
| Scanned PDF | Empty image pages are rendered and OCR'd; `page:N` references; partial status and OCR warnings | 10 MB, 50 pages; up to 10 OCR'd pages |
| PNG / JPEG | Tesseract OCR; `image:N` reference; partial status and confidence notes | 10 MB, 30 MP |

Failure paths are explicit: unsupported types, extension/MIME mismatch, empty or
oversized input, corrupt PDFs, password-protected PDFs, too many pages, scans with
no readable text, OCR failure, timeouts, and rate limits.

**Source views:** The result can be inspected as Source, Reading (source wording
unchanged), Cards (source-derived), and Audio-first (browser speech plus a
transcript). Reading and Cards do not call AI. Browser speech uses a voice
installed on the device; it does not autoplay and is not a validated Bangla TTS
provider.

**Not implemented:** AI simplification, AI-generated key points and definitions,
AI image descriptions, server-side Bangla TTS, speech input, accounts, storage,
and history.

## Product principle

**Information should adapt to the person—not force the person to adapt to the
information.**

Shobai prioritizes usable core workflows, user control, source traceability, and
transparent uncertainty. It is not a diagnostic tool, an accessibility
certification, or a replacement for a teacher, professional, or original source.

## Technology

- Next.js 16 App Router, React 19, TypeScript
- `zod` runtime schemas for input and output
- `unpdf` (PDF.js) for text-layer PDF extraction and scanned-page rendering
- `@napi-rs/canvas` for rendering scanned PDF pages before OCR
- `tesseract.js` with bundled English and Bangla language data for OCR
- `vitest` for unit and integration tests
- `playwright-core` + `axe-core` for the browser smoke test
- Server-only route handler at `POST /api/extract`; no AI provider keys are needed
- Optional Upstash Redis REST for shared rate limiting across instances

## Getting started

Prerequisites: Node.js 20.9+ (verified on Node 24.13.0) and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. No AI or speech key is required for the implemented
features. Do not put real credentials in `.env.example`, source control, client
components, or browser-visible variables.

### Checks

```bash
npm run lint       # ESLint
npm run typecheck  # next typegen + tsc
npm test           # 68 unit/integration tests
npm run build      # production build
```

Browser and API smoke tests require a running build:

```bash
npm run build
npm run start
npm run test:api   # 19 live endpoint checks
npm run test:ui    # 34 keyboard, mobile, upload, mode, audio, zoom, forced-colors, reduced-motion, and axe checks
```

`npm run fixtures:generate` rebuilds the test fixtures (requires the
`pdf-lib` dev dependency; `@napi-rs/canvas` is also a runtime dependency). Fixtures
are committed so the tests do not depend on installed fonts.

## Repository map

```text
app/
  api/extract/route.ts     POST /api/extract (Node runtime)
  reader/                  input form, extraction result, reader page
  settings/                preference page
  communication/           future-module disclosure page
  layout.tsx, page.tsx     shell, navigation, landing page
components/
  preferences-provider.tsx localStorage-backed preference context
  reader/                  result presentation, source views, browser speech
  settings/                preference controls
lib/
  api/                     request parsing and response mapping
  processing/              text, PDF, OCR, language, readability, orchestration
  security/                upload sniffing, limits, rate limiting
  validation/              zod input, output, and preference schemas
  config.ts, errors.ts     shared limits and safe error mapping
types/                     domain and API types
tests/
  unit/                    validators, extraction helpers, rate limits
  integration/             PDF, OCR, and route-handler tests
  fixtures/                test PDF/PNG/JPEG files, including one real scan
scripts/
  generate-fixtures.mjs    fixture generator
  smoke-api.mjs            live API smoke test
  smoke-ui.mjs             headless keyboard/mobile/axe smoke test
```

## Documentation

- [API.md](API.md) — extraction contract, limits, errors, and privacy behavior.
- [PRD.md](PRD.md) — users, requirements, non-goals, and acceptance criteria.
- [PLAN.md](PLAN.md) — sequenced work and verified progress.
- [ARCHITECTURE.md](ARCHITECTURE.md) — system boundaries and data flow.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — accessible interaction and visual rules.
- [AI_SPEC.md](AI_SPEC.md) — safe, validated AI transformation behavior.
- [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md) — privacy and safety baseline.
- [TESTING.md](TESTING.md) — test plan and recorded local results.
- [RESEARCH.md](RESEARCH.md) — assumptions, extraction evidence, and open questions.
- [PROVIDER_REVIEW.md](PROVIDER_REVIEW.md) — desk review of AI and Bangla TTS providers; no quality claim.
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md) — truthful demonstration outline.
- [AGENT.md](AGENT.md) and [SKILL.md](SKILL.md) — contributor and coding-agent rules.

## Current limitations

- AI simplification, AI-generated key points/definitions, AI image descriptions,
  and server-side Bangla TTS are not implemented. Reading and Cards are
  source-preserving/source-derived, and Audio-first uses browser speech.
- Scanned PDF OCR is capped at 10 pages per request; longer scans return a partial
  result with a warning. Each rendered scan page is capped at 8 MP to bound
  memory, and the 25-second timeout still applies.
- OCR was tested on synthetic images, a synthetic scanned PDF, and one
  public-domain real English scan through the scanned-PDF path. Bangla OCR was
  tested only on a synthetic image. Handwriting, tables, formulas, and low-quality
  photos remain untested.
- The 25-second timeout stops the response, but a parser or OCR worker may finish
  in the background.
- The rate limiter is in-memory and per process by default. Set
  `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to use a shared store; if
  that store is unreachable, the limiter falls back to the per-process bucket.
  Client identity is read from `x-forwarded-for`/`x-real-ip`, so a trusted proxy
  must set those headers.
- Browser speech depends on voices installed on the device. Bangla voice
  availability and pronunciation have not been validated, playback is not
  server-side, and some browser voices may use a network service.
- No accounts, persistence, history, or downloads exist. Content is processed in
  memory and is not stored.
- Automated axe checks found no serious or critical WCAG violations on the tested
  pages, including the source views. A 200% text-size check, a forced-colors
  emulation check, and a reduced-motion emulation check passed. No manual
  screen-reader, manual forced-colors/zoom, physical-device, or formal WCAG audit
  has been completed.
- Bangla OCR quality has not been established beyond the synthetic fixture; only
  one public-domain real English scan has been tested.

## Project and competition context

The proposal targets the TechArenaX Vibe Coding Challenge — Season 01, theme
**Empower People**, with Accessibility & Digital Inclusion as the primary
category. Public TechArenaX posts accessed 27 Nov 2026 confirm that Season 01 is
fully online and open to everyone, solo or duo (maximum 2 members), with a BDT 100
per-team registration fee, registration by **5 December 2026, 11:59 PM Bangladesh
time (UTC+6)**, and project submission on **7–10 December 2026 (UTC+6)**. The
posts also describe 3 themes and 9 categories. Confirm the theme/category labels,
rules, prize details, and submission requirements with the organizers before
relying on them.

Team members and roles are not recorded in this repository; they must be supplied
before submission. The pitch is: **Shobai makes digital information adapt to
people—not the other way around.**

## Contributing

Read [AGENT.md](AGENT.md), [SKILL.md](SKILL.md), and the relevant design,
security, AI, and testing documents before implementation. Keep pull requests
focused on a complete workflow, include tests, preserve source/adaptation
distinctions, document unsupported cases, and never claim a capability that has
not been verified.
