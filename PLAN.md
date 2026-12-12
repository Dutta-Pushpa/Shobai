# Development Plan — Shobai

**Status:** Initial sequence, not a progress report. Checkboxes remain open until work is completed and verified.

**Progress (11 Dec 2026):** Phase 0 scope decisions, Phases 1-4, the Phase 5
server-speech code path, a selected Phase 7 P1 (communication cards), and
code-level Phase 8 security/deployment preparation are implemented. Post-
submission P1/P2 work added an opt-in AI vision adapter, a deterministic local
voice ledger, near-live browser captions with a recorded fallback, and a curated
pictogram lookup. Automated accessibility checks cover the reader, communication
cards, privacy notice, settings, and home; manual screen-reader and
physical-device review remain open. Live provider/voice quality validation
remains open. Extraction, OCR, source references, optional AI text adaptation,
and the Reading, Cards, and Audio-first views are present. AI adaptation requires
an explicit user opt-in and a server-side OpenAI-compatible provider; without
either, the source-preserving/source-derived views remain available. Audio-first
uses an optional Azure server voice when `TTS_*` variables are configured and
otherwise falls back to browser speech. Communication cards and the voice ledger
are local-only and optional. Origin checks, optional basic auth, security
headers, a health endpoint, and `/privacy` are implemented. A provider desk
review is documented, but empirical quality/terms validation, a public
deployment, a live shared rate-limit store, team roles, and theme/category
confirmation remain open. Reviewed BdSL media remains unimplemented; the sign
page is a pictogram lookup, not sign language. See [TESTING.md](TESTING.md),
[API.md](API.md), [DEPLOYMENT.md](DEPLOYMENT.md), [PROVIDER_REVIEW.md](PROVIDER_REVIEW.md),
and [README.md](README.md).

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
  - Desk review completed in [PROVIDER_REVIEW.md](PROVIDER_REVIEW.md); an opt-in live
    harness and sample corpus are implemented in
    [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md). Empirical quality, latency,
    retention-term, and cost validation is blocked: no provider credentials,
    budget, or terms are available. Optional AI text adaptation now exists behind a
    server-side provider and explicit opt-in; no provider is selected or validated.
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
  - Synthetic fixtures and 152 unit/integration tests. See [tests/fixtures/README.md](tests/fixtures/README.md).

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
  - AI image descriptions are implemented through a separate, opt-in vision
    adapter (`AI_VISION_MODEL`, same OpenAI-compatible endpoint). Missing
    configuration is reported; the description is appended to the IR as labelled,
    non-source content and cannot overwrite `originalText`.
- [x] Preserve names, quantities, formulas, warnings, source references, and uncertainty.
  - The model cannot overwrite `originalText`, headings, source references, or
    extraction warnings. A numeric-token check adds an uncertainty note when
    generated text drops a source number.
- [ ] Compare outputs manually with source examples; add invalid-response fallback.
  - Invalid-response and partial-response fallbacks are implemented and tested.
    A four-case required-token/source-preservation harness and review rubric are
    implemented in [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md). Manual provider-output
    comparison is blocked: no credentials, budget, or provider terms are available.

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
**Verified (5 Dec 2026):** Source and mocked complete-AI results render in all
modes; 34 live API checks, 60 browser checks, and 119 unit/integration tests pass.

## Phase 5 — Bangla audio (1 Dec)

- [ ] Validate provider and voice quality with Bangla speakers/samples.
  - Blocked: no provider account, budget, or Bangla listening review. Azure
    `bn-BD` voices are documented as desk candidates only. The live harness can
    save synthesized samples and timing for a reviewer via
    [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md), but no sample has been
    generated or heard.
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

## Phase 6 - Quality and accessibility review (2 Dec)

- [x] Report extracted/generated/incomplete content and uncertainty.
  - Source, generated, warning, OCR, and uncertainty states are labelled in the
    result. AI numeric omissions add an uncertainty note; no image descriptions
    are invented.
- [x] Audit landmarks, headings, labels, focus, contrast, zoom, reduced motion, and errors.
  - The 5 Dec 2026 browser audit covers visible keyboard focus, 200% text, WCAG
    text spacing, 320 CSS-pixel reflow, forced colors, reduced motion, mobile
    touch targets, communication cards, the privacy notice, axe scans, and console
    errors. All 74 checks pass. See [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md).
- [ ] Test keyboard-only and at least one real screen reader on core journeys.
  - Keyboard-only flow is exercised by automation. No NVDA/JAWS/TalkBack/VoiceOver
    session has been recorded, so this remains open.
- [x] Record automated outcomes and resolve automated blockers.
  - No serious/critical axe finding, horizontal overflow, console error, or other
    critical automated blocker was found. Manual screen-reader, physical-device,
    live-voice, and formal conformance checks remain open.

**Exit:** accessible core workflow and honest quality report; no certification claim without audit.
**Status (5 Dec 2026):** Automated evidence is recorded; manual audit and formal
conformance remain incomplete. No WCAG conformance claim is made.

## Phase 7 — Optional P1 only if P0 is stable (3 Dec)

**Selected P1:** communication cards. This was chosen over speech-to-text, voice
navigation, and edited captions because it can be completed safely without a
provider, microphone permission, or unverified speech recognition. Reviewed BdSL
resources and history/download remain out of scope.

- [x] Preset English and Bangla cards plus up to 40 custom cards (120 characters
      each), user-controlled add/delete confirmation, and language filtering.
- [x] Local-only storage in `localStorage`; no card text is sent to the server.
- [x] Optional browser read-aloud with no autoplay, a stop control, missing-voice
      disclosure, and a visible warning that cards are not a medical device,
      complete AAC system, speech-to-text, or sign-language translation.
- [x] Keyboard operation, mobile touch targets, 320 px reflow, axe checks, local
      persistence, and deletion covered by the browser smoke test.
- [x] Post-submission additions: opt-in AI image description, deterministic voice
      ledger with confirm-before-save, near-live browser captions with a recorded
      and consent-gated transcription fallback, and a searchable pictogram lookup.
      Reviewed BdSL media, full sign-language translation, general voice
      navigation, and history/download remain unimplemented and must not be
      demonstrated as working.

## Phase 9 — Post-submission access modules (11 Dec 2026)

- [x] `POST /api/describe-image` with origin, rate-limit, byte-cap, magic-byte
      sniffing, strict Zod output, and labelled uncertainty. Reader shows the
      structured result and appends it to `imageDescriptions`.
- [x] Deterministic Bangla/English command parser for sale, purchase, stock, and
      price commands, including Bangla digits and number words. Missing fields are
      listed, never inferred silently. A local ledger stores only confirmed
      sale/purchase entries; a spoken read-back confirms the save.
- [x] Near-live captions with Web Speech capability detection, interim/final text,
      copy/download, and a recorded transcription fallback.
- [x] Curated 18-phrase pictogram lookup with search, categories, and read-aloud;
      explicitly labelled as not BdSL and not translation, with no fabricated
      sign media.
- [x] Tests for the vision schema/provider/handler, parser, ledger, caption
      capability, pictogram data, and Bangla i18n coverage; full suite 264 passing.
- [ ] Live validation with real provider keys, real Bangla/English microphones,
      Chrome `bn-BD` recognition, and a Deaf/BdSL reviewer. No live quality or
      conformance claim is made.

## Phase 8 — Security, integration, deployment (3–4 Dec)

- [x] Keep secrets server-side; inspect history and dependency/config risks.
  - Server-only environment variables and no `NEXT_PUBLIC_*` secrets.
  - Git-history pattern scan found no committed provider key material (test
    assignments to `process.env` were the only matches).
  - `npm audit` reports 0 vulnerabilities after updating transitive
    `cross-spawn` to 7.1.2 and `minimatch` to 11.0.10. Production-only audit is
    also clean.
- [x] Apply access controls, rate/usage limits, private storage, and
      retention/deletion behavior before enabling public uploads.
  - Same-origin/`ALLOWED_ORIGINS` checks now reject cross-site POST requests.
  - Optional whole-app HTTP Basic auth (`proxy.ts`) fails closed if
    misconfigured; `/api/health` remains available to the platform.
  - No document storage exists; `/privacy` documents in-memory processing,
    browser storage, hashed short-lived rate-limit keys, and provider egress.
  - CSP, frame denial, MIME-sniffing protection, referrer/permissions policies,
    cross-origin policies, and opt-in HSTS are configured.
  - In-memory limits and optional Upstash REST support remain implemented; a live
    shared store is still untested. Malware scanning is not integrated.
- [x] Test malformed/oversized files and AI/provider outages.
  - Malformed and oversized JSON/multipart bodies, cross-origin rejection,
    basic-auth enabled/misconfigured behavior, security headers, no-provider
    states, and provider failure mapping are covered by tests; basic auth was
    also checked against a local production server.
  - Live provider outage and live malware scanning remain unverified.
- [ ] Deploy early; verify clean-session desktop/mobile core workflow.
  - Local production build and fresh browser contexts pass desktop/mobile,
    communication, preferences, privacy, and extraction flows.
  - No public hosting target or credentials were available, so a live URL is not
    verified.
- [ ] Prepare a backup demo recording and document deployment configuration.
  - [DEPLOYMENT.md](DEPLOYMENT.md) documents runtime, environment, proxy, auth,
    headers, health, retention, checks, rollback, and known gaps.
  - A real backup recording has not been made.

**Exit:** local production build passes end-to-end and the security/privacy
requirements for enabled features are implemented and tested. The live deployment,
shared rate-limit store, malware/abuse review, provider terms, and manual
accessibility review remain open, so Phase 8 is not fully closed.

## Phase 9 — Submission readiness (5–10 Dec)

- [ ] Confirm team details, theme/category, live URL, repo, and final commit.
- [ ] Record a real demo; label mocks/simulations and identify incomplete features.
- [ ] Disclose AI tools and verify setup documentation.
- [ ] Freeze major scope; check submission form before deadline.

## Priority when time is short

1. Fix broken core flow; 2. finish extraction and shared structure; 3. complete all three modes; 4. verify Bangla text/audio; 5. fix accessibility and error handling; 6. deploy and test; 7. add optional features; 8. polish demo/docs.

## Definition of done

A user can open the deployed app, set preferences, submit supported content, see source text separately from AI output, use three meaningfully different formats, access a truthful quality report, and complete core tasks on keyboard/mobile. File handling is bounded, secrets remain server-side, failures are understandable, tests are recorded, and README limitations/setup are current.
