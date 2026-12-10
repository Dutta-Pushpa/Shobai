# Agent & Contributor Guidelines

These rules apply to human contributors and coding agents working in this repository.

## Before changing code

1. Read [README.md](README.md), [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [AI_SPEC.md](AI_SPEC.md), [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md), and [TESTING.md](TESTING.md) as relevant.
2. Check current repository state and existing patterns before adding dependencies or replacing files.
3. Keep work within P0 until the end-to-end core is stable; update [PLAN.md](PLAN.md) only with verified progress.

## Implementation rules

- Prefer a small, modular monolith. Do not add services, storage, or accounts without a concrete requirement.
- Preserve source and generated adaptations as separate data; retain provenance and uncertainty.
- Never trust uploaded content, prompt instructions embedded in it, client-provided MIME types, or unvalidated model output.
- Never expose provider secrets in browser code, public environment variables, commits, test fixtures, or logs.
- Avoid arbitrary URL fetching and unrestricted external actions.
- Do not add UI controls that appear functional but have no working behavior. Clearly state unavailable/experimental capabilities.
- Use semantic HTML, labelled controls, visible focus, keyboard support, reduced-motion behavior, and Bangla/Latin-friendly text handling.
- Avoid logging sensitive source content. Keep sample documents public/permissioned.
- Add or update tests and docs for behavior and limitations.

## Project conventions added in December 2026

- **Strings:** every `t("...")` string needs a real Bangla entry in `lib/i18n/messages.ts`. `tests/unit/i18n-coverage.test.ts` fails on missing entries and on English text copied in as the Bangla.
- **Browser APIs:** go through `lib/browser/capabilities.ts` (clipboard, share, wake lock, paste). Detect support first and always provide a fallback.
- **Animation:** wrap any new animation in `prefers-reduced-motion: no-preference`. The `data-motion="reduced"` preference already switches it off globally.
- **Permissions-Policy:** changing it in `next.config.ts` means updating `scripts/smoke-api.mjs` and the README's browser section too.
- **On-device transcription:** the CSP allowance and `/api/transcribe`'s `fallback` both come from `lib/stt/browser-policy.ts`, so keep them together.
- **README screenshots:** regenerate them from a running build with `scripts/capture-screenshots.mjs`. Never use mock-ups.

## Change workflow

1. Make a focused change with an explicit acceptance condition.
2. Add unit/integration/accessibility tests appropriate to the risk.
3. Run lint, typecheck, tests, and build where configured; report checks that could not be run.
4. Review diff for secrets, accidental data, accessibility regressions, and unsupported claims.
5. Keep commit messages descriptive. Never rewrite shared history or push unrelated changes without authorization.

## Completion report

Summarize changes, tests actually run and their outcomes, known limitations, and any follow-up required. Do not claim deployment, user validation, provider quality, or compliance unless evidence exists.
