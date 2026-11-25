# Development Plan — Shobai

**Status:** Initial sequence, not a progress report. Checkboxes remain open until work is completed and verified.

## Delivery rule

Ship one complete, reliable upload-to-adaptive-output flow before secondary modules. Do not trade core reliability, accessibility, or privacy for feature count. The dates below reproduce the proposal's suggested internal schedule and are planning targets only; confirm official competition dates with organizers.

## Phase 0 — Scope and feasibility (25–26 Nov 2026 target)

- [ ] Confirm team, roles, stack, and competition/submission facts.
- [ ] Freeze P0/P1/P2 scope and supported file types, size, and retention.
- [ ] Test PDF extraction on text and scanned samples; use permitted/public test documents.
- [ ] Compare multimodal/simplification providers and Bangla TTS using representative samples; record quality, cost, limits, privacy terms, and fallback.
- [ ] Define content IR, threat model, and initial accessibility journeys.

**Exit:** key dependencies tested; unsupported capabilities clearly identified.

## Phase 1 — App foundation (26 Nov target)

- [ ] Establish responsive semantic application shell and route structure.
- [ ] Implement input form, preference controls, visible focus, and loading/error/empty states.
- [ ] Add local-only preference persistence if useful; provide a guest path.
- [ ] Run keyboard and mobile smoke tests.

**Exit:** user can navigate and submit sample text without AI integration.

## Phase 2 — Extraction and input safety (27–28 Nov)

- [ ] Enforce a documented allowlist, byte limit, and server-side content validation.
- [ ] Implement pasted-text handling and supported PDF/image extraction.
- [ ] Preserve page/section references and original extracted text.
- [ ] Handle unsupported, malformed, empty, oversized, encrypted, and timeout cases.
- [ ] Add extraction fixtures and tests.

**Exit:** test inputs yield usable extraction or actionable safe errors.

## Phase 3 — Adaptive Content Engine (29 Nov)

- [ ] Define and validate typed content IR.
- [ ] Create server-only provider interfaces and validated transformations.
- [ ] Generate simplified language, key points, definitions, and image descriptions as supported.
- [ ] Preserve names, quantities, formulas, warnings, source references, and uncertainty.
- [ ] Compare outputs manually with source examples; add invalid-response fallback.

**Exit:** one validated result supplies every presentation mode.

## Phase 4 — Adaptive Switch (30 Nov)

- [ ] Build Simplified Reading and Visual Learning Cards.
- [ ] Build Audio-first transcript view; connect playback only after voice validation.
- [ ] Add section navigation, source inspection, text/spacing controls, and partial states.
- [ ] Verify mode changes are semantic/structural, not just styling.

**Exit:** three modes use the same processed content without re-upload.

## Phase 5 — Bangla audio (1 Dec)

- [ ] Validate provider and voice quality with Bangla speakers/samples.
- [ ] Implement server-side synthesis, transcript, and keyboard-accessible controls.
- [ ] Test error, latency, pronunciation, section alignment, and no-autoplay behavior.

**Exit:** playback is reliable and matches visible text, or the limitation is explicitly disclosed.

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
