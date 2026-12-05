# Implementation Plan

## [Overview]

Perform a comprehensive codebase audit and implement a prioritized set of fixes and improvements for Shobai, an adaptive accessibility web application (Next.js 16, React 19, TypeScript) targeting both TechArenaX Season 01 submission readiness (7–10 Dec 2026) and production launch preparation. The codebase is functionally complete and well-tested (119 unit/integration tests, 34 API checks, 60 UI/accessibility checks all passing), but the audit identified concrete issues across correctness, security, accessibility, ML/AI quality, testing gaps, and production readiness. The plan prioritizes P0 critical bugs and security issues first, then P1 high-impact reliability and usability improvements, followed by P2 medium and P3 low enhancements. No changes are made until the user explicitly confirms.
## [Types]

### New types

| Name | File | Specification |
|------|------|---------------|
| `SpeechSupportStatus` | `types/speech.ts` | Discriminated union: `{ supported: true; voices: SpeechSynthesisVoice[] } | { supported: false } | { supported: null }` to replace the current `boolean | null` tri-state from `useSyncExternalStore`, eliminating the "null means checking" ambiguity. |
| `RateLimitStoreError` | `types/api.ts` (new error types file) | Error type for rate-limit store failures to distinguish store-unreachable from store-rejected errors. |

### Modified types

| Name | File | Required change |
|------|------|-----------------|
| `AccessPreferences` | `types/preferences.ts` | Set `imageDescriptions: false` and `captions: false` as defaults since these features are not implemented (currently `true`, mismatching the disabled controls in `settings-form.tsx`). |
| `ExtractResponse` | `types/api.ts` | No change required; document that client timeout (45s) exceeds server timeout (25s) and is intentional. |

No new domain types are required for the core extraction/adaptation/speech features; existing `ProcessedDocument`, `ContentSection`, `AdaptationInfo`, `CommunicationCard`, `SpeechCapability`, and `SpeechStatusSuccess` types are complete and well-specified.
## [Files]

### New files

| Path | Purpose |
|------|---------|
| `lib/security/audit.ts` | Centralized security audit helpers: secret-exposure scan (grep for `NEXT_PUBLIC_*` secrets and provider keys in client bundles), origin misconfiguration detection, and CSP violation reporting. |
| `tests/unit/security-audit.test.ts` | Unit tests for security audit helpers (secret scanning, origin validation edge cases). |
| `tests/integration/deployment-smoke.test.ts` | Integration smoke tests for production deployment: health endpoint, clean-session text extraction, view switching, communication cards persistence, and origin rejection against a `next start` server. |
| `scripts/check-secrets.mjs` | CLI script to scan the repository and built client assets for accidental `NEXT_PUBLIC_*` secrets, provider keys, or credentials before deployment. |

### Existing files to modify

| Path | Specific change |
|------|-----------------|
| `lib/api/extract-handler.ts` | Fix content-type sniffing to use exact mime-type parsing instead of `includes()` substring matching, reducing risk of misrouting requests with unusual but related content types. |
| `lib/processing/ocr.ts` | Add process-exit / serverless-cold-start cleanup: register `terminateOcrWorkers()` on `process.exit` and `beforeExit` to prevent Tesseract worker memory leaks in long-running or serverless processes. Add a worker recycling mechanism. |
| `lib/processing/pdf.ts` | Change `extractionStatus` logic: only mark `"partial"` when OCR actually fails or pages are skipped, not when OCR succeeds. A fully successful OCR of all image-only pages should report `"complete"` with OCR warnings, not `"partial"`. |
| `lib/processing/text.ts` | In `splitIntoSections`, guard against duplicate section IDs when `startIndex > 0` by verifying uniqueness. |
| `lib/ai/adapt.ts` | Extend the numeric-token preservation check (`preservationNotes`) to also scan `keyPoints` and `definitions` for dropped source numbers, not just `simpleText`. |
| `lib/ai/openai-compatible.ts` | Add a `Content-Type: application/json` validation on the provider response and mask the `apiKey` in any error logging. |
| `lib/tts/azure.ts` | Add validation that the Azure voice name matches the expected locale pattern for the language (e.g., `bn-*` voices for Bangla) to catch misconfigured `TTS_VOICE_BN`/`TTS_VOICE_EN` values early. |
| `lib/security/rate-limit.ts` | Fix the Upstash PEXPIRE NX logic: on the first INCR that creates a key, always set expiry (not NX), or use a sliding-window approach where PEXPIRE is re-applied on each increment. Currently a heavily used key never expires because PEXPIRE NX only fires on key creation. |
| `lib/security/origin.ts` | Add a unit-testable pure function `normalizeOrigin` export (currently not exported) and add handling for `Origin: null` from sandboxed requests (already returns false — verify test coverage). |
| `components/preferences-provider.tsx` | Sync `applyPreferences` to also update `document.documentElement.lang` when the user changes `language` preference, so screen readers announce the correct language. Currently `lang="en"` is hardcoded in `layout.tsx`. |
| `app/layout.tsx` | Remove hardcoded `lang="en"` on `<html>`; set it dynamically based on user language preference with a fallback to `"en"`. |
| `components/reader/audio-reader.tsx` | Improve voice selection: match voices by exact language tag (`bn-BD`, `en-US`) rather than `startsWith("bn")`/`startsWith("en")`, which could match unintended locales. |
| `components/communication/communication-board.tsx` | Same voice-selection improvement as audio-reader; also add validation that custom card IDs don't conflict with default card IDs. |
| `lib/communication/cards.ts` | In `parseStoredCards`, reject custom card IDs that collide with default card IDs to prevent shadowing. |
| `types/preferences.ts` | Change defaults for `imageDescriptions` and `captions` to `false` (features not implemented). |
| `next.config.ts` | Add `X-Content-Security-Policy` report-only header option for monitoring CSP violations in production without breaking functionality. |
| `README.md` | Update "Current limitations" to reflect newly confirmed issues and fixes. |
| `TESTING.md` | Add entries for security-audit tests, deployment smoke tests, and secret-check script. |

### Files to delete or move

None. Do not delete fixtures, tests, or documentation; they serve as evidence.

### Configuration updates

- `package.json`: No new dependencies required for P0/P1. If P2 deployment work proceeds, consider adding a lightweight secret-scanning dependency only if the custom `scripts/check-secrets.mjs` proves insufficient.
- `.env.example`: Already documents all variables correctly with no real values. No changes needed.
## [Functions]

### New functions

| Name | File | Signature | Purpose |
|------|------|-----------|---------|
| `auditSecrets` | `lib/security/audit.ts` | `(paths: string[]) => Promise<{ found: boolean; matches: string[] }>` | Scans specified paths for `NEXT_PUBLIC_*` secrets, provider keys, and credential patterns. |
| `checkOriginConfig` | `lib/security/audit.ts` | `(env: Record<string, string|undefined>) => { valid: boolean; issues: string[] }` | Validates origin and ALLOWED_ORIGINS configuration for consistency. |
| `terminateOcrWorkersOnExit` | `lib/processing/ocr.ts` | `() => void` | Registers `terminateOcrWorkers()` on `process.exit` and `beforeExit` to prevent Tesseract worker memory leaks. |
| `runDeploymentSmoke` | `tests/integration/deployment-smoke.test.ts` | N/A (test file) | End-to-end smoke test against a `next start` production server. |
| `checkSecretsCLI` | `scripts/check-secrets.mjs` | N/A (script) | CLI entry point for `auditSecrets`; exits non-zero if secrets found. |

### Modified functions

| Name | File | Required change |
|------|------|-----------------|
| `handleExtract` | `lib/api/extract-handler.ts` | Replace `contentType.includes("application/json")` / `contentType.includes("multipart/form-data")` with exact media-type parsing. |
| `buildPdfDocument` | `lib/processing/pdf.ts` | Change `extractionStatus` to `"complete"` when OCR succeeds on all image-only pages; keep `"partial"` only for failures/skips. |
| `splitIntoSections` | `lib/processing/text.ts` | Add uniqueness guard for generated section IDs. |
| `mergeSection` / `preservationNotes` | `lib/ai/adapt.ts` | Extend numeric-omission check to `keyPoints` and `definitions`. |
| `getConfiguredAiProvider` | `lib/ai/openai-compatible.ts` | Add response content-type validation and ensure API key never appears in logs. |
| `getConfiguredSpeechProvider` | `lib/tts/azure.ts` | Add voice/locale pattern validation. |
| `checkRateLimit` / `upstashStore` | `lib/security/rate-limit.ts` | Fix PEXPIRE NX expiry logic so keys expire correctly. |
| `applyPreferences` | `components/preferences-provider.tsx` | Set `document.documentElement.lang` based on `preferences.language`. |
| `parseStoredCards` | `lib/communication/cards.ts` | Reject custom card IDs colliding with default card IDs. |

### Removed functions

None.
## [Classes]

### New classes

None required.

### Modified classes

| Name | File | Specific modifications |
|------|------|------------------------|
| `AppError` | `lib/errors.ts` | No change required; already well-designed with safe error mapping. |
| `PreferencesProvider` | `components/preferences-provider.tsx` | Add `lang` attribute sync in `applyPreferences`. |

### Removed classes

None.

## [Dependencies]

### New packages

None for P0/P1. The existing dependency set is sufficient:
- Next.js 16, React 19, TypeScript (core framework)
- zod (runtime validation)
- unpdf, `@napi-rs/canvas`, tesseract.js + `@tesseract.js-data/{ben,eng}` (PDF/OCR)
- vitest, playwright-core, axe-core (testing)
- pdf-lib (dev, fixture generation)

### Version changes

None required. `npm audit` already reports 0 vulnerabilities.

### Integration requirements

None. All integrations (origin check, rate limit, basic auth, AI adapter, TTS adapter) are already implemented behind interfaces.

## [Testing]

### Test approach

All testing is deterministic and local; no live provider calls are made unless credentials are supplied.

1. **Unit (vitest):**
   - New: `tests/unit/security-audit.test.ts` — test `auditSecrets`, `checkOriginConfig`, rate-limit edge cases (Upstash expiry, fallback to memory), origin validation edge cases (`Origin: null`, sandboxed requests, forwarded headers).
   - Existing 119 tests remain the regression baseline; no modifications unless a defect is found.

2. **Integration:**
   - New: `tests/integration/deployment-smoke.test.ts` — smoke tests against `next start`: health endpoint public, clean-session text extraction, view switching, communication cards persistence, origin rejection (`FORBIDDEN_ORIGIN`), basic-auth gate (401/200/503), security headers present.
   - Existing integration tests (PDF, image, speech-api, timeout, api) remain unchanged.

3. **End-to-end / browser:**
   - Re-run `npm run test:ui` (60 checks) after any frontend change; add language-attribute (`<html lang>`) verification to the UI smoke test.
   - Manual screen-reader and physical-device testing per `ACCESSIBILITY_AUDIT.md` (not automatable).

4. **Security:**
   - Run `scripts/check-secrets.mjs` before any deployment commit.
   - Re-run `npm run test:api` (34 checks), `npm run lint`, `npm run typecheck`, `npm run build`, `npm audit` before declaring a release candidate.

### Existing test modifications

None required unless defects surface during verification. If defects are found, add focused unit/integration tests following existing naming (`tests/unit/*.test.ts`, `tests/integration/*.test.ts`) and update `TESTING.md`.

### Validation strategy

- Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` before any commit.
- Run `npm run test:api` and `npm run test:ui` against a `next start` production server before declaring end-to-end readiness.
- Record exact command, date/environment, pass/fail count, and limitations in `TESTING.md` per AGENT.md completion-report rules.
## [Implementation Order]

### P0 — Critical (bugs, security, correctness)

1. **Fix rate-limit Upstash expiry logic** (`lib/security/rate-limit.ts`): Keys never expire under load because `PEXPIRE NX` only fires on creation. Fix so keys expire after the window. Affects security/rate limiting under shared-store deployments.
2. **Fix PDF extractionStatus over-pessimism** (`lib/processing/pdf.ts`): Successful OCR of all image-only pages currently reports `"partial"`. Change to `"complete"` with OCR warnings. Affects accuracy of quality reports.
3. **Fix preferences defaults mismatch** (`types/preferences.ts`): `imageDescriptions` and `captions` default to `true` but features are unimplemented and controls are disabled. Set to `false`.
4. **Add Tesseract worker cleanup** (`lib/processing/ocr.ts`): Register `terminateOcrWorkers()` on process exit to prevent memory leaks. Affects long-running/serverless processes.
5. **Add secret-scanning script** (`scripts/check-secrets.mjs` + `lib/security/audit.ts`): Prevent accidental credential commits before deployment.

### P1 — High (reliability, UX, accessibility)

6. **Set `<html lang>` dynamically** (`components/preferences-provider.tsx`, `app/layout.tsx`): Screen readers need correct language when user switches to Bangla. Currently hardcoded `lang="en"`.
7. **Extend numeric-omission check to keyPoints/definitions** (`lib/ai/adapt.ts`): Currently only checks `simpleText`. Missing numbers in other generated fields go undetected.
8. **Improve voice selection matching** (`components/reader/audio-reader.tsx`, `components/communication/communication-board.tsx`): `startsWith("bn")`/`startsWith("en")` can match unintended locales. Match exact language tags.
9. **Prevent custom card ID collision with defaults** (`lib/communication/cards.ts`): A custom card with the same ID as a default could shadow it.
10. **Add section ID uniqueness guard** (`lib/processing/text.ts`): Prevent duplicate IDs when `startIndex > 0`.

### P2 — Medium (architecture, ML quality, performance)

11. **Exact content-type parsing** (`lib/api/extract-handler.ts`): Replace substring `includes()` matching with proper media-type parsing.
12. **AI provider response content-type validation** (`lib/ai/openai-compatible.ts`): Validate provider returns `application/json`.
13. **Azure voice/locale validation** (`lib/tts/azure.ts`): Catch misconfigured `TTS_VOICE_BN`/`TTS_VOICE_EN` early.
14. **Add deployment smoke tests** (`tests/integration/deployment-smoke.test.ts`): Automate production-build verification.

### P3 — Low (optional enhancements)

15. **CSP report-only header** (`next.config.ts`): Monitor violations without breaking.
16. **PWA/manifest for offline access** (`public/manifest.json`): Optional progressive enhancement.
17. **Rate-limit reset endpoint**: Expose `resetRateLimits()` via an admin route if needed.

### Handoff step

Present plan summary to user; await explicit confirmation before implementing any step.