# Implementation Plan

## [Overview]

Add speech-to-text (audio/video transcription) capability to Shobai so users can upload an audio file and receive a transcript, with Bangla as a primary target language. Groq Whisper (`whisper-large-v3-turbo`, free tier, multilingual including Bangla) is the server-side primary provider; the existing browser-local Whisper worker is the offline fallback; if both fail, a clear error is shown steering users to pasted-text / PDF / image input. Audio is processed transiently and never stored by Shobai; sending audio to Groq is an explicit, consented action disclosed in the UI and privacy notice. No new npm packages are required � Groq is called with plain `fetch`, consistent with the existing OpenAI-compatible adapter, and `@huggingface/transformers` is already a dependency for the browser fallback.

## [Types]

### New types (in `types/speech.ts`)

| Name | Specification |
|------|---------------|
| `TranscriptionLanguage` | `"bn" \| "en" \| "und"` � content language for transcription. `und` lets Groq auto-detect; browser Whisper defaults to English unless Bangla is chosen explicitly (per spike findings). |
| `TranscriptChunk` | `{ timestamp: [number, number | null]; text: string }` � timestamped segment returned by a provider. |
| `TranscriptionResult` | `{ text: string; chunks: TranscriptChunk[]; language: TranscriptionLanguage; duration: number; model: string; device: "groq" \| "browser" \| "wasm" \| "webgpu"; loadMs: number; inferenceMs: number; totalMs: number }` � normalized provider output. |
| `TranscriptionProvider` | Interface `{ name: string; languages: TranscriptionLanguage[]; transcribe(input: TranscriptionInput): Promise<TranscriptionResult> }` � provider contract implemented by Groq and browser Whisper. |
| `TranscriptionInput` | `{ audio: Float32Array; duration: number; language: TranscriptionLanguage }` � 16 kHz mono PCM audio plus duration, same shape as the spike worker. |
| `TranscriptionCapability` | `{ configured: boolean; provider?: string; fallback: "browser" }` � non-secret status exposed by `GET /api/transcribe`. |
| `TranscribeRequest` | Zod-inferred type: `{ language: TranscriptionLanguage; sectionId?: string }` (audio comes as multipart file). |

### Modified types

| Name | File | Required change |
|------|------|-----------------|
| `ErrorCode` | `lib/errors.ts` | Add `TRANSCRIPTION_NOT_CONFIGURED`, `TRANSCRIPTION_TOO_LARGE`, `TRANSCRIPTION_FAILED`, `TRANSCRIPTION_TIMEOUT`, `TRANSCRIPTION_PROVIDER_ERROR`. |
| `InputMode` | `app/reader/reader-client.tsx` | Extend `"text" \| "file"` to `"text" \| "file" \| "audio"`. |

No new domain types are required for the core transcription feature beyond the speech types above.

## [Files]

### New files

| Path | Purpose |
|------|---------|
| `lib/stt/groq.ts` | Groq Whisper transcription provider. Reads `GROQ_API_KEY` (server-only), posts 16 kHz mono WAV/FLAC to `https://api.groq.com/openai/v1/audio/transcriptions` with `whisper-large-v3-turbo`, returns normalized `TranscriptionResult`. Returns `null` when `GROQ_API_KEY` is absent. |
| `lib/stt/browser-whisper.ts` | Client-side browser Whisper provider. Loads the worker and posts `TranscriptionInput`; wraps the existing spike worker logic as a `TranscriptionProvider`. Always available in browsers that support Web Audio + Workers; degrades to a clear "unsupported" result otherwise. |
| `lib/stt/whisper.worker.ts` | Web Worker adapted from `app/spike/transcribe/whisper.worker.ts`. Decodes audio to 16 kHz mono, loads Whisper (tiny/base/small, WASM/WebGPU), transcribes with timestamps, posts progress/result/error messages. Productized: removes spike UI, exposes provider interface, keeps model/device/RTF metrics. |
| `lib/stt/capability.ts` | `getTranscriptionCapability()` — returns whether Groq is configured and that the browser fallback exists. Used by `GET /api/transcribe`. |
| `lib/api/transcribe-handler.ts` | `handleTranscribe(request)` — origin check, rate limit (separate `transcribe:` bucket), multipart audio parsing, size/duration bounds, delegates to Groq provider, returns JSON transcript. Never stores audio or transcript. |
| `app/api/transcribe/route.ts` | Route handler: `GET` returns capability status; `POST` delegates to `handleTranscribe`. `runtime = "nodejs"`, `maxDuration = 60`. |
| `lib/validation/transcribe.ts` | Zod schema `transcribeRequestSchema` for `{ language, sectionId? }` plus file validation (audio MIME types, size cap). |
| `tests/unit/stt-groq.test.ts` | Unit tests for Groq provider: configured vs unconfigured, request building, error mapping, API key masking in logs. |
| `tests/unit/stt-browser.test.ts` | Unit tests for browser-whisper provider: availability check, input normalization, unsupported-browser handling. |
| `tests/unit/transcribe-handler.test.ts` | Unit tests for handler: origin rejection, rate limiting, bad file type, oversized file, missing language, Groq success/failure paths. |
| `tests/integration/transcribe-api.test.ts` | Integration smoke test against `next start`: `GET /api/transcribe` status, successful transcription, origin rejection, oversized rejection, missing config. |

### Existing files to modify

| Path | Specific change |
|------|-----------------|
| `lib/config.ts` | Add `STT_LIMITS`: `maxDurationSeconds` (600), `maxFileBytes` (25 MB), `timeoutMs` (60 000), `sampleRate` (16 000), `groqModel` (`whisper-large-v3-turbo`), supported audio MIME types. |
| `lib/errors.ts` | Add the five `TRANSCRIPTION_*` error codes above with HTTP status and user-facing `nextStep` (suggest text/PDF/image input on failure). |
| `types/speech.ts` | Add the new transcription types listed in [Types]. |
| `app/reader/reader-client.tsx` | Add `"audio"` input mode: audio file input + language select (bn/en/auto) + "Transcribe audio" button. Flow: try Groq (server) → on failure/unconfigured fall back to browser Whisper → on both failure show clear error + suggest text/PDF/image. Add explicit consent notice before sending audio to Groq ("Audio will be sent to Groq for transcription. It is not stored by Shobai. Groq's terms apply."). Display transcript, timestamped chunks, metrics (model, device, RTF, load/inference time), and a "Use transcript as source text" action that feeds the transcript into the text input / reader views. |
| `components/settings/settings-form.tsx` | Enable the "Audio/video transcription" control: remove it from the disabled "later phases" list (it is now implemented), keep "Image descriptions" and "Captions" disabled. Update the field hint accordingly. |
| `components/privacy/privacy-content.tsx` | Disclose that transcription optionally sends audio to Groq (third-party), transiently, not stored by Shobai; browser fallback keeps audio on-device. |
| `README.md` | Update Features and Known limitations: transcription is now supported (Groq primary, browser fallback), Bangla accuracy is variable and should be verified against a reference transcript, privacy model changes when Groq is used. |
| `TESTING.md` | Add entries for STT unit tests, transcribe API integration test, and secret-check (already covered). |

### Files to delete or move

None. The `/spike/transcribe` throwaway page remains as-is (it is marked noindex, unlinked, and gated behind `SHOBAI_ENABLE_TRANSCRIPTION_SPIKE`). The product worker (`lib/stt/whisper.worker.ts`) is a clean productization, not a replacement for the spike.

### Configuration updates

- `.env.example`: Document `GROQ_API_KEY` (server-only, optional) under a new "Optional speech-to-text transcription" section. Never `NEXT_PUBLIC_`.
- `package.json`: No new dependencies. `@huggingface/transformers` (already present) powers the browser fallback; Groq uses `fetch`.


## [Functions]

### New functions

| Name | File | Signature | Purpose |
|------|------|-----------|---------|
| `getConfiguredTranscriptionProvider` | `lib/stt/groq.ts` | `() => TranscriptionProvider \| null` | Returns Groq provider if `GROQ_API_KEY` is set, else `null`. |
| `transcribe` (Groq) | `lib/stt/groq.ts` | `(input: TranscriptionInput) => Promise<TranscriptionResult>` | Posts audio to Groq Whisper `whisper-large-v3-turbo`, parses JSON + timestamps, returns normalized result. |
| `getBrowserWhisperProvider` | `lib/stt/browser-whisper.ts` | `() => TranscriptionProvider` | Returns browser Whisper provider (WASM/WebGPU via worker). |
| `transcribe` (browser) | `lib/stt/browser-whisper.ts` | `(input: TranscriptionInput) => Promise<TranscriptionResult>` | Posts to worker, waits for result, returns normalized result or throws. |
| `getTranscriptionCapability` | `lib/stt/capability.ts` | `() => TranscriptionCapability` | Non-secret status: Groq configured? fallback available? |
| `handleTranscribe` | `lib/api/transcribe-handler.ts` | `(request: Request) => Promise<Response>` | Origin check → rate limit → parse audio → Groq transcribe → JSON transcript response. |
| `transcribeRequestSchema` | `lib/validation/transcribe.ts` | Zod schema | Validates `language` (`bn\|en\|und`) and optional `sectionId`. |

### Modified functions

| Name | File | Required change |
|------|------|-----------------|
| `handleSubmit` / `validate` | `app/reader/reader-client.tsx` | Add `"audio"` branch: build multipart with audio file + language, call `/api/transcribe`, implement Groq→browser fallback, display transcript + "Use as source text". |
| `validate` | `app/reader/reader-client.tsx` | For audio mode: check file present, audio MIME type, size cap, duration cap (client-side estimate). |
| Reader privacy note | `app/reader/reader-client.tsx` | Add Groq consent notice when transcription is attempted and Groq is configured. |
| Settings disabled list | `components/settings/settings-form.tsx` | Remove "Audio/video transcription" from disabled controls; update hint text. |

### Removed functions

None.

## [Classes]

### New classes

None. Providers are plain objects implementing the `TranscriptionProvider` interface (type), consistent with the existing `SpeechProvider` / `AdaptationProvider` pattern. No class inheritance is needed.

### Modified classes

None.

## [Dependencies]

### New packages

None. `@huggingface/transformers` (already a dependency) is used by the browser fallback worker. Groq is called via native `fetch` (consistent with `lib/ai/openai-compatible.ts`).

### Version changes

None.

### Integration requirements

- `GROQ_API_KEY` server-only environment variable. Without it, `GET /api/transcribe` reports `configured: false` and the client goes straight to the browser fallback.
- Rate limiting: a separate `transcribe:` bucket in `lib/security/rate-limit.ts` (reuses existing `checkRateLimit` with a distinct key prefix; no code change needed, just a new key at call site).
- Origin check: `POST /api/transcribe` uses `assertAllowedRequestOrigin` (existing).
- Privacy: audio is sent to Groq only after explicit consent; never stored; browser fallback keeps audio on-device.

## [Testing]

### Test approach

All provider calls are mocked — no live Groq or network calls in unit/integration tests unless `SHOBAI_STT_REQUIRE_LIVE` is set.

1. **Unit (vitest):**
   - `tests/unit/stt-groq.test.ts` — Groq provider: returns null without key; builds correct request (model, language, file); maps HTTP errors to `AppError` codes; never logs `GROQ_API_KEY`.
   - `tests/unit/stt-browser.test.ts` — browser provider: availability, worker message round-trip, unsupported-browser error.
   - `tests/unit/transcribe-handler.test.ts` — origin rejection, rate limiting, bad/oversized file, missing language, Groq success and failure paths.
   - Existing 119-unit-test baseline remains; add focused tests only if defects surface.

2. **Integration:**
   - `tests/integration/transcribe-api.test.ts` — against `next start`: `GET /api/transcribe` capability status, successful transcription with a small audio fixture, origin rejection (`403`), oversized rejection (`413`), missing-config graceful fallback.
   - Existing integration tests unchanged.

3. **End-to-end / browser:**
   - Re-run `npm run test:ui` after frontend changes; add audio-input and transcription fallback coverage to the UI smoke test.
   - Manual: transcribe a known Bangla clip and a known English clip, compare against reference transcript (CER/WER), verify fallback when Groq is unavailable, verify consent notice appears, verify transcript can be used as source text.

4. **Security:**
   - Run `scripts/check-secrets.mjs` before deployment (ensures `GROQ_API_KEY` is not prefixed with `NEXT_PUBLIC_` and not committed).

### Validation strategy

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm audit` before any commit.
- `npm run test:api` against `next start` before declaring readiness.
- Record command, date, environment, pass/fail counts, and limitations in `TESTING.md` per `AGENT.md` rules.

## [Implementation Order]

### Phase 1 — Provider layer (no UI)

1. Add `STT_LIMITS` and transcription `ErrorCode`s (`lib/config.ts`, `lib/errors.ts`).
2. Add transcription types to `types/speech.ts`.
3. Create `lib/validation/transcribe.ts` (zod schema).
4. Create `lib/stt/groq.ts` (Groq provider) + `tests/unit/stt-groq.test.ts`.
5. Create `lib/stt/whisper.worker.ts` + `lib/stt/browser-whisper.ts` + `tests/unit/stt-browser.test.ts`.
6. Create `lib/stt/capability.ts`.

### Phase 2 — API route + handler

7. Create `lib/api/transcribe-handler.ts` + `tests/unit/transcribe-handler.test.ts`.
8. Create `app/api/transcribe/route.ts` (GET status + POST transcribe).
9. Add `GROQ_API_KEY` to `.env.example`; document in README configuration.

### Phase 3 — Reader integration + settings + privacy

10. Add `"audio"` input mode to `app/reader/reader-client.tsx` with Groq→browser fallback, consent notice, transcript display, chunk/metrics view, and "Use as source text" action.
11. Enable transcription in `components/settings/settings-form.tsx` (remove from disabled list).
12. Disclose Groq transcription in `components/privacy/privacy-content.tsx`.
13. Update `README.md` features + known limitations; update `TESTING.md`.

### Phase 4 — Integration tests + verification

14. Create `tests/integration/transcribe-api.test.ts`; run against `next start`.
15. Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check-secrets`, `npm audit`.
16. Manual verification: Bangla + English clips, fallback behavior, consent notice, "use as source text".

### Handoff step

Present plan summary to user; await explicit confirmation before implementing any step.