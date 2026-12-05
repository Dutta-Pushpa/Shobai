# Research & Validation Log — Shobai

**Status:** Proposal-derived assumptions; no user research or live provider tests
are claimed here. The optional AI and speech adapters have deterministic tests
only.

## Research questions

1. Which input-to-output workflow is most useful to people with different access preferences?
2. Which supported PDF and image cases can the chosen extraction stack handle reliably?
3. Does simplification preserve factual meaning for Bangla-first learners and English readers?
4. Which Bangla TTS/STT options work acceptably across names, dialects, and speaking styles, and what are their costs/retention terms?
5. Can users distinguish extracted source from AI-generated adaptations and understand uncertainty notes?
6. Can the core task be completed with keyboard and screen-reader workflows on mobile and desktop?

## Current assumptions to validate

- One shared transformation can serve reading, audio, and visual cards.
- A guest-first flow is valuable and feasible within privacy and abuse constraints.
- Bangla-first simplification is a meaningful differentiator.
- Text and image/PDF inputs cover a useful initial scope.
- A quality report improves trust when it is specific and understandable.

These are hypotheses from the project proposal, not established findings.

## Evidence plan

### Feasibility tests

Create a small, permissioned/public corpus: ordinary text PDF, scanned PDF, Bangla and English passages, image/diagram, table/formula, low-quality scan, and adversarial prompt-injection document. Compare extraction manually to source and record supported/unsupported cases. Evaluate AI and speech providers on the same samples; capture date/version, language, cost, limits, latency, retention terms, and failure modes.

### Formative usability

Recruit a small, diverse group of participants with varied access preferences, with informed consent and accessible study materials. Ask participants to complete realistic tasks using their preferred assistive technology. Do not request diagnoses or sensitive documents. Record method and sample size; report findings as formative, not representative. Provide compensation/access accommodations where appropriate.

### Evaluation metrics

Track extraction spot-check accuracy, preserved names/numbers/units/formulas, unsupported/uncertain cases correctly flagged, completion and time to first useful output, mode-switch comprehension, keyboard blockers, screen-reader issues, perceived clarity/usefulness, and provider cost/latency. Define scoring and thresholds before interpreting results. Never fabricate impact or success numbers.

## Phase 0 decisions (26 Nov 2026)

These decisions freeze the Phase 2 input contract. They are implementation
choices, not validated user research.

| Topic | Decision | Evidence |
|---|---|---|
| Pasted text | Supported, 60,000 characters / 2 MB | Automated tests |
| Text-layer PDF | Supported, 10 MB / 50 pages, per-page references | Automated tests |
| Scanned PDF | Image-only pages rendered and OCR'd, up to 10 pages; partial status and warnings | Automated test on a synthetic scanned PDF; blank scan returns `NO_TEXT` |
| Images | PNG/JPEG OCR, 10 MB / 30 MP, English and Bangla | Automated tests on synthetic images; one real English scan through the scanned-PDF path |
| OCR stack | `tesseract.js` with bundled `eng` and `ben+eng` data; `@napi-rs/canvas` for PDF page rendering | Local OCR runs and tests |
| PDF stack | `unpdf` (PDF.js) | Local extraction and page-render tests |
| Output contract | Runtime-validated `ProcessedDocument` with `zod` | Schema tests |
| Retention | No document persistence; in-memory per request | Code review |
| Rate limiting | 30 requests / 10 minutes per client; in-memory by default, optional Upstash Redis REST | Unit, mocked-store, and API tests |
| Source views | Reading, Cards, and Audio-first use the same returned document; generated fields and server speech are optional | Browser smoke test, including mocked AI and server-speech results |
| AI adaptation | Optional OpenAI-compatible text adapter; off by default; source-preserving fallback | Unit/integration tests with a mocked provider; no live model call |
| Server speech | Optional Azure TTS adapter behind `GET/POST /api/speech`; per-section chunks; browser fallback; no storage | Unit/API tests with a mocked provider; no live synthesis or Bangla listening review |
| AI/speech providers | Not selected or live-tested | No credentials or terms; see below |

### Open provider evaluation

The plan requires comparing multimodal/simplification and Bangla TTS providers
on representative samples. A **desk review** is documented in
[PROVIDER_REVIEW.md](PROVIDER_REVIEW.md): Azure exposes `bn-BD` and `bn-IN` neural
voices, Google exposes `bn-IN`, ElevenLabs lists Bengali, and Amazon Polly has no
Bengali voice. Empirical quality, latency, cost, and retention-term validation has
**not** been done because no provider credentials, budget, or terms were available.
Record quality, cost, latency, limits, retention/training terms, and fallback
before enabling any provider. An optional text adapter is implemented but remains
off without server configuration and explicit opt-in; it has not been evaluated
with a live model. An optional Azure speech adapter is implemented behind a
server-side endpoint with fixed voices, escaped SSML, and a per-section chunk
limit; it has not been evaluated with a live account or Bangla listening review.
Browser speech is a local fallback and has not been evaluated for Bangla quality.

## Evidence log

| Date | Question/method | Sample | Observation | Limitation | Decision/next step |
|---|---|---|---|---|---|
| 2026-11-26 | Can `unpdf` extract per-page text and detect pages without a text layer? | Synthetic 2-page text PDF, image-only PDF, 51-page PDF, encrypted PDF, corrupt PDF | Per-page text returned with correct page count; image-only PDF produced empty text; encrypted PDF raised `PasswordException`; corrupt file failed parsing; 51 pages exceeded the limit | Synthetic fixtures only; no real scans | Support text-layer PDFs; map errors safely |
| 2026-11-27 | Can scanned PDF pages be rendered and OCR'd without exceeding the request timeout? | Synthetic 1-page and 10-page image-only PDFs; blank scan; one public-domain real English scan embedded in a PDF | 1-page synthetic OCR returned the expected text; 10 synthetic pages completed in about 15 seconds; the real scan returned the expected title text with 36% confidence and a low-confidence warning; blank scan returned `NO_TEXT`; results are partial and labelled | One real English scan only; no Bangla real scans, handwriting, tables, or low-quality photos | OCR up to 10 image-only pages with an explicit cap and warnings; expect complex pages to be slower and possibly time out |
| 2026-11-26 | Can `tesseract.js` read English and Bangla images? | Synthetic 900×240 PNGs with known phrases | Expected English and Bangla phrases were returned; OCR output is labelled `partial` with a warning | Clean synthetic images only; no handwriting, tables, or low-quality scans | Support PNG/JPEG OCR with explicit uncertainty; test real scans later |
| 2026-11-27 | Do keyboard, mobile reflow, source views, audio controls, forced colors, reduced motion, and automated accessibility checks work? | Headless Chrome at 1280×900 and 375×812; axe WCAG 2.0/2.1 A/AA; forced-colors and reduced-motion emulation | 34 browser checks passed; no serious or critical axe violations; no horizontal overflow; 44 px primary controls; 200% text size, forced-colors, and reduced-motion checks passed; no speech autoplay | No manual screen reader, manual forced-colors/zoom check, or physical-device test | Keep Phase 6 manual accessibility audit open |
| 2026-11-27 | Does the optional shared rate-limit store issue the expected commands and fail safely? | Mocked Upstash REST response and failure | Command shape and hashed key checked; failure fell back to the in-memory bucket | No live Redis/Upstash instance | Configure and test a real store before public multi-instance launch |
| 2026-11-27 | Which providers plausibly support Bangla speech? | Official Azure, Google, ElevenLabs, and Amazon Polly documentation, checked 27 Nov 2026 | Azure lists `bn-BD` and `bn-IN`; Google lists `bn-IN`; ElevenLabs lists Bengali; Polly lists no Bengali voice | Desk review only; no API calls, audio samples, human listening, cost quotes, or retention-term review | Azure is the first Bangla candidate to test; Google/ElevenLabs are alternatives; Polly is excluded for Bangla |
| 2026-12-03 | Does the optional AI adapter preserve source and handle disabled, missing, partial, malformed, and failed provider states? | Deterministic mocked provider responses; mocked complete-AI browser result | Source fields stayed unchanged; invalid/unknown fields were rejected; partial, not-configured, failed, and numeric-omission warnings appeared; generated labels rendered; 101 unit/integration and 44 browser checks passed | No live model, Bangla human review, prompt-injection exercise, latency, cost, or retention-term test | Keep AI opt-in and source fallback; evaluate a chosen provider before any quality claim |
| 2026-12-03 | Does the optional speech adapter preserve source, bound requests, and fail safely without a provider? | Deterministic mocked Azure responses; 4,000-character chunk splitter tests; mocked server-speech browser view | Missing configuration returned `SPEECH_NOT_CONFIGURED`; client SSML is not accepted; text/voice values were escaped/validated; provider failures mapped to safe errors without leaking the body; audio headers and bytes were correct in tests; browser did not request synthesis before Play | No live account, Bangla listening test, latency/cost measurement, audio/section synchronization measurement, or retention-term review | Keep server speech optional and browser fallback labelled; evaluate before claiming Bangla voice quality |
| 2026-12-05 | Can a safe Phase 7 P1 be completed without a provider, and do the Phase 8 controls behave correctly? | Communication-card unit/browser tests; origin and basic-auth unit tests; local production server with auth enabled and misconfigured; live API/UI smoke | Custom cards stayed local and deleted with confirmation; no autoplay; same-origin accepted and cross-site rejected; health stayed public; reader returned 401 without credentials, 200 with credentials, and 503 on one-variable misconfiguration; headers/health passed; 34 API and 60 browser checks passed | No physical AAC/AT review, public deployment, live shared store, malware scan, or provider outage | Keep communication cards labelled as a local aid; retain optional basic auth for private deployments and complete live deployment review before claims |
| — | Compare multimodal/simplification and Bangla TTS providers | — | Desk review plus mocked text/speech adapter tests; no live provider quality test | No credentials, budget, or terms | Evaluate before claiming AI/speech quality; do not present mocked output as live |

## Sources and provenance

The attached project proposal and roadmap supplied the initial product
hypotheses, intended users, feature priorities, suggested architecture, and
competition context. Public TechArenaX posts accessed 27 Nov 2026 confirm the
Season 01 format, fee, registration deadline, and submission window; the
proposal's theme/category labels and team roles still need organizer/user
confirmation. Add links and access dates for future external evidence;
distinguish source facts, project decisions, and open questions.
