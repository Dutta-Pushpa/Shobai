# Development Plan — Shobai

**Status:** Initial sequence, not a progress report. Checkboxes remain open until work is completed and verified.

**Progress (3 Dec 2026):** Phase 0 scope decisions, Phases 1–4, and the Phase 5
server-speech code path are implemented. Live provider/voice quality validation
remains open. Extraction, OCR, source references, optional AI text
adaptation, and the Reading, Cards, and Audio-first views are present. AI
adaptation requires an explicit user opt-in and a server-side OpenAI-compatible
provider; without either, the source-preserving/source-derived views remain
available. Audio-first uses an optional Azure server voice when `TTS_*` variables
are configured and otherwise falls back to browser speech. A provider desk review
is documented, but empirical quality/terms validation, team roles, and
theme/category confirmation remain open. AI image descriptions remain
unimplemented. See [TESTING.md](TESTING.md), [API.md](API.md),
[PROVIDER_REVIEW.md](PROVIDER_REVIEW.md), and [README.md](README.md).

## Delivery rule

Ship one complete, reliable upload-to-adaptive-output flow before secondary modules. Do not trade core reliability, accessibility, or privacy for feature count. The dates below reproduce the proposal's suggested internal schedule and are planning targets only; confirm official competition dates with organizers.

## Phase 0 — Scope and feasibility (25–26 Nov 2026 target)

- [ ] Confirm team, roles, stack, and competition/submission facts.
  - Stack confirmed: Next.js 16, React 19, TypeScript. Public TechArenaX posts (accessed 27 Nov 2026) confirm a fully online Season 01, solo or duo (maximum 2), BDT 100 per team, registration by 5 Dec 2026 11:59 PM Bangladesh time (UTC+6), and project submission 7–10 Dec 2026. Team members/roles and the proposal's theme/category labels still need confirmation.
- [x] Freeze P0/P1/P2 scope and supported file types, size, and retention.
  - P0 input scope: pasted text, text-layer PDF, scanned-PDF OCR, PNG/JPEG OCR. Limits: 10 MB, 50 pages, 60,000 characters, 30 MP, 25 s, 10 OCR'd PDF pages. Retention: in-memory only. See [API.md](API.md).
- [x] Test PDF extraction on text and scanned samples; use permitted/public test documents.
  - Synthetic text, partial, scanned, blank-scan, encrypted, corrupt, and 51-page fixtures tested, plus one public-domain real English scan. Scanned PDF pages are rendered and OCR'd up to 10 pages; a blank scan returns `NO_TEXT`. Image OCR is tested separately.
- [ ] Compare multimodal/simplification providers and Bangla TTS using representative samples; record quality, cost, limits, privacy terms, and fallback.
  - Desk review completed in [PROVIDER_REVIEW.md](PROVIDER_REVIEW.md). Empirical quality, latency, retention-term, and cost validation is blocked: no provider credentials, budget, or terms are available. Optional AI text adaptation now exists behind a server-side provider and explicit opt-in; no provider is selected or validated.
- [x] Define content IR, threat model, and initial accessibility journeys.
  - `ProcessedDocument` types and runtime schema exist; the threat model is in [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md); journeys are in [PRD.md](PRD.md).

**Exit:** key dependencies tested; unsupported capabilities clearly identified.
**Exit status:** extraction dependencies tested; AI/TTS providers have a desk review but remain empirically untested, so provider selection is still open.

## Phase 1 — App foundation (26 Nov target)

- [x] Establish responsive semantic application shell and route structure.
- [x] Implement input form, preference controls, visible focus, and loading/error/empty states.
- [x] Add local-only preference persistence if useful; provide a guest path.
- [x] Run keyboard and mobile smoke tests.
  - Headless Chrome: skip link/focus, keyboard submission, 375 px reflow, 44 px controls, preference persistence. See [TESTING.md](TESTING.md).

**Exit:** user can navigate and submit sample text without AI integration.
**Verified (26 Nov 2026):** text submission returns extracted source with no AI call.

## Phase 2 — Extraction and input safety (27–28 Nov)

- [x] Enforce a documented allowlist, byte limit, and server-side content validation.
  - Magic-byte sniffing, extension/MIME cross-check, 10 MB limit, pre-parse body cap, pixel limit, page limit, and rate limit. See [API.md](API.md).
- [x] Implement pasted-text handling and supported PDF/image extraction.
  - Text, text-layer PDF with page references, scanned-PDF page OCR (up to 10 pages), and PNG/JPEG OCR in English and Bangla.
- [x] Preserve page/section references and original extracted text.
  - `page:N`, `text:N`, and `image:N` references with `/part:N` for splits.
- [x] Handle unsupported, malformed, empty, oversized, encrypted, and timeout cases.
  - Automated tests cover the listed cases; a stalled extraction is mapped to `TIMEOUT`, though a live OCR timeout was not run.
- [x] Add extraction fixtures and tests.
  - Synthetic fixtures and 101 unit/integration tests. See [tests/fixtures/README.md](tests/fixtures/README.md).

**Exit:** test inputs yield usable extraction or actionable safe errors.
**Verified (27 Nov 2026):** 19 live API checks and 34 browser checks passed; scanned PDF pages are OCR'd with explicit partial/uncertainty labels; blank scans return an actionable error.

## Phase 3 — Adaptive Content Engine (29 Nov)

- [x] Define and validate typed content IR.
  - `ProcessedDocument`, section types, and response schemas are runtime-validated.
- [x] Create server-only provider interfaces and validated transformations.
  - `lib/ai/` contains a provider-neutral interface, an OpenAI-compatible adapter,
    a strict adaptation schema, and merge logic. Missing configuration returns
    `not_configured`; provider failure returns `failed` without failing extraction.
- [x] Generate simplified language, key points, and definitions when a provider is
  configured and the user opts in.
  - AI image descriptions require a vision-capable transport and remain
    unsupported.
- [x] Preserve names, quantities, formulas, warnings, source references, and uncertainty.
  - The model cannot overwrite `originalText`, headings, source references, or
    extraction warnings. A numeric-token check adds an uncertainty note when
    generated text drops a source number.
- [ ] Compare outputs manually with source examples; add invalid-response fallback.
  - Invalid-response and partial-response fallbacks are implemented and tested.
    Manual provider-output comparison is blocked: no credentials, budget, or
    provider terms are available.

**Exit:** one validated result supplies every presentation mode when a provider is
available; source-only modes remain when it is not.
**Status (3 Dec 2026):** Implementation and deterministic tests complete. Live AI
quality and provider-term validation remain open.

## Phase 4 — Adaptive Switch (30 Nov)

- [x] Build Simplified Reading and Visual Learning Cards.
  - Reading and Cards show validated AI-generated fields when present, labelled
    separately, and fall back to source-preserving/source-derived content when AI
    is disabled, not configured, partial, or failed.
- [x] Build the Audio-first transcript view and speech controls without autoplay.
  - Browser speech is the fallback; the Phase 5 server-speech path is implemented
    separately and remains live-validation open.
- [x] Add section navigation, source inspection, text/spacing controls, and partial states.
- [x] Verify mode changes are semantic/structural, not just styling.
  - Source, Reading, Cards, and Audio-first are separate tabbed panels; Reading and Cards use different structures, not just CSS. The saved presentation preference selects the initial mode after hydration.

**Exit:** three modes use the same processed content without re-upload.
**Verified (3 Dec 2026):** Source and mocked complete-AI results render in all
modes; 25 live API checks, 44 browser checks, and 101 unit/integration tests pass.

## Phase 5 — Bangla audio (1 Dec)

- [ ] Validate provider and voice quality with Bangla speakers/samples.
  - Blocked: no provider account, budget, or Bangla listening review. Azure
    `bn-BD` voices are documented as desk candidates only.
- [x] Implement server-side synthesis, transcript, and keyboard-accessible controls.
  - Azure adapter behind `GET/POST /api/speech`; server-selected voices, escaped
    SSML, 4,000-character chunks, 20-second provider timeout, no storage. Browser
    speech remains the labelled fallback.
- [x] Test error handling, bounded timeouts, section selection, and no-autoplay behavior.
  - Deterministic provider/API tests cover configuration, invalid/oversized
    requests, provider failure, response headers, and voice selection. Browser
    smoke tests cover section highlighting, controls, server-mode status, and no
    autoplay.
- [ ] Measure live latency, pronunciation, and sentence-level audio alignment
      with a real Bangla voice.
  - Blocked with the provider/voice validation above. The current UI highlights
    the active section and discloses that sentence-level alignment is unavailable.

**Exit:** playback is reliable and matches visible text, or the limitation is explicitly disclosed.
**Status (3 Dec 2026):** Server synthesis and transcript-aligned section selection
are implemented with explicit limitations. Live provider/voice quality validation
remains open, so no Bangla TTS quality claim is made.

## Phase 6 — Quality and accessibility review (2 Dec)

- [ ] Report extracted/generated/incomplete content and uncertainty.
- [ ] Audit landmarks, headings, labels, focus, contrast, zoom, reduced motion, and errors.
- [ ] Test keyboard-only and at least one screen reader on core journeys.
- [ ] Record real outcomes and resolve critical blockers.

**Exit:** accessible core workflow and honest quality report; no certification claim without audit.

## Phase 7 — Optional P1 only if P0 is stable (3 Dec)

Candidate order: test speech-to-text; a bounded navigation command set; editable captions; communication cards; reviewed BdSL resource references; history/download. For each, define behavior, complete the flow, test failure and safety, and document limits. Remove unfinished features from the demo.

## Phase 8 — Security, integration, deployment (3–4 Dec)

- [ ] Keep secrets server-side; inspect history and dependency/config risks.
- [ ] Apply access controls, rate/usage limits, private storage, and retention/deletion behavior before enabling public uploads.
  - In-memory limits are implemented; optional Upstash Redis REST support is implemented but not tested against a live store. Access controls, storage, and retention policy remain open.
- [ ] Test malformed/oversized files and AI/provider outages.
- [ ] Deploy early; verify clean-session desktop/mobile core workflow.
- [ ] Prepare a backup demo recording and document deployment configuration.

**Exit:** live build passes end-to-end and security/privacy requirements are met for enabled features.

## Phase 9 — Submission readiness (5–10 Dec)

- [ ] Confirm team details, theme/category, live URL, repo, and final commit.
- [ ] Record a real demo; label mocks/simulations and identify incomplete features.
- [ ] Disclose AI tools and verify setup documentation.
- [ ] Freeze major scope; check submission form before deadline.

## Priority when time is short

1. Fix broken core flow; 2. finish extraction and shared structure; 3. complete all three modes; 4. verify Bangla text/audio; 5. fix accessibility and error handling; 6. deploy and test; 7. add optional features; 8. polish demo/docs.

## Definition of done

A user can open the deployed app, set preferences, submit supported content, see source text separately from AI output, use three meaningfully different formats, access a truthful quality report, and complete core tasks on keyboard/mobile. File handling is bounded, secrets remain server-side, failures are understandable, tests are recorded, and README limitations/setup are current.
