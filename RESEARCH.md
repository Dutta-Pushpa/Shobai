# Research & Validation Log — Shobai

**Status:** Proposal-derived assumptions; no user research or provider tests are claimed here.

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

## Evidence log template

| Date | Question/method | Sample | Observation | Limitation | Decision/next step |
|---|---|---|---|---|---|
| — | Not yet tested | — | — | No user/provider evidence recorded in this repository yet | Run Phase 0 checks in [PLAN.md](PLAN.md) |

## Sources and provenance

The attached project proposal and roadmap supplied the initial product hypotheses, intended users, feature priorities, suggested architecture, and competition context. Verify competition dates and rules directly with organizers before relying on them. Add links and access dates for future external evidence; distinguish source facts, project decisions, and open questions.
