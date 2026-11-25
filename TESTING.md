# Testing Strategy — Shobai

**Status:** Planned test approach. No test outcomes are claimed by this document.

## Test layers

- **Unit:** validators, preference logic, output formatting, source-reference handling, safe error mapping, and individual extraction utilities.
- **Integration:** supported text/PDF/image through extraction, schema validation, generated outputs, report, and provider outage paths. Mock external services for deterministic tests; maintain separate opt-in provider smoke tests.
- **End-to-end:** guest journey from input through all Adaptive Switch modes on desktop/mobile and a clean browser session.
- **Accessibility:** automated semantic/contrast checks plus manual keyboard, zoom/reflow, and screen-reader workflow tests.
- **Security/privacy:** malformed and oversized input, type spoofing, prompt-injection fixtures, secret exposure checks, retention/deletion, rate limits, and log review.

## Functional matrix

| Scenario | Expected result |
|---|---|
| Paste Bangla or English text | Result follows chosen language; source remains distinguishable |
| Supported text PDF | Extracted sections and source/page references are shown |
| Supported image | Description is labelled generated; uncertainty is shown if needed |
| Switch among 3 modes | Same processed source appears in distinct reading/audio/cards structures |
| Audio mode | Transcript is available; controls work by keyboard; no autoplay |
| Change preferences | Presentation updates without requiring disability labels |
| Unsupported/corrupt/empty/oversized file | Rejected safely with a clear next step |
| Provider timeout/rate limit/unavailable | Actionable failure or partial result; no crash or false success |
| Invalid model JSON/schema | Output is rejected; safe fallback and status appear |
| Ambiguous table/formula/diagram | Uncertainty is disclosed; system does not invent details |
| Prompt injection in file | Treated as content only; no policy override or external action |
| Keyboard-only core task | All inputs/actions work with visible focus and logical order |
| Screen reader core task | Headings, labels, progress, errors, mode state, and controls are announced |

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

Automated scans do not establish WCAG conformance. Record browser, assistive technology, method, sample size, findings, and unresolved issues. Do not state conformance without a qualified audit.

## Test corpus and evaluation

Use public or permissioned files only. Include Bangla and English, text and scanned PDFs, supported images, poor-quality OCR, tables, formulas, large headings, and adversarial embedded instructions. Record test fixture provenance and expected extraction/uncertainty. Avoid personal or confidential source material.

## Commands and reporting

Expected repository scripts are `npm run lint`, `npm run typecheck`, `npm test` (when configured), and `npm run build`. Run applicable checks before merging. Add exact command, date/environment, pass/fail count, and limitations to release notes. Do not record an unrun test as passed.
