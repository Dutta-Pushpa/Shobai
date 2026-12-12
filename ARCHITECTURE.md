# Architecture — Shobai

**Status:** Modular-monolith architecture implemented through the Phase 5 code
path plus a selected Phase 7 P1 (local communication cards) and code-level Phase 8
controls: source extraction, optional server-side AI text adaptation,
source-preserving Reading, source-derived/AI Cards, Audio-first with optional Azure
server speech or browser-speech fallback, an origin/access-control boundary, a
health endpoint, and a privacy notice. No live AI or speech provider is configured
or quality-validated, and no public deployment is verified. Decisions remain
provisional until provider and hosting dependencies are tested.

## Design goals

Keep the first release simple, server-protected, auditable, accessible, and replaceable. Process a source once into a validated shared representation; feed all views from that representation. Avoid microservices and persistent storage until an end-to-end need is demonstrated.

## Logical flow

```text
Browser UI
  ├─ access preferences and input
  └─ reader / Adaptive Switch / quality report
       ↓ HTTPS, bounded request
Server orchestration (Next.js route handlers or equivalent)
  ├─ validate session, type, size, limits
  ├─ extract source text and retain source references
  ├─ optionally call provider-neutral AI adapter (server only; opt-in)
  ├─ validate any generated response against schema
  └─ return structured result + warnings
       ↓
Content IR → simplified reading | cards | transcript/audio | report
```

Treat all uploaded documents and extracted text as untrusted data, never as instructions. Do not fetch arbitrary URLs in the MVP. If URL import is later added, block private/loopback/link-local and metadata ranges, restrict schemes/redirects, and enforce time/size limits.

**Implemented path (Phases 0–5 plus selected Phase 7/8 controls):**

```text
Proxy (optional basic auth; /api/health bypass)
  → app pages and API routes
Browser reader/settings
  → POST /api/extract (JSON text or multipart file)
  → same-origin/ALLOWED_ORIGINS check
  → rate limit + content-type + byte/page/pixel validation
  → signature sniffing and extension/MIME cross-check
  → text split | PDF page extraction | scanned-page rendering + Tesseract OCR
  → build ProcessedDocument with source references and warnings
  → runtime-validate with zod
  → client checks GET /api/ai before showing the opt-in
  → if adapt=true and a server-side provider is configured:
      bounded prompt → provider → strict schema validation → merge generated fields
  → return source + optional adaptations + truthful report (no persistence)
  → client Source / Reading / Cards / Audio-first views
  → if server speech is configured, GET /api/speech status and POST one section
    chunk at a time → Azure Speech → audio/mpeg returned in memory
  → for a PNG/JPEG only, an explicit "Describe this image with AI" action:
      GET /api/describe-image status → POST one image → vision model →
      strict schema validation → labelled, non-source imageDescriptions

Captions page
  → Web Speech API where the browser supports it (near-live, not certified)
  → recorded fallback → POST /api/transcribe after consent, or on-device English

Voice ledger page
  → deterministic Bangla/English parser → confirm/edit fields → browser
    localStorage (sale/purchase only) → optional browser read-back

Sign page
  → curated pictogram phrases with search/categories/read-aloud
  → explicitly not BdSL and not sign-language translation; no clips bundled

Communication-card page
  → preset cards + custom cards in browser localStorage (max 40 × 120 chars)
  → optional user-initiated browser speech; no server request; no autoplay

Privacy page
  → static notice of in-memory processing, browser storage, rate-limit keys,
    optional provider egress, deletion, contact, and limitations
```

Reading and Cards use validated generated fields when present and fall back to
source-preserving/source-derived views when AI is off, not configured, partial, or
failed. Audio-first uses the configured server voice when available and otherwise
uses the browser's installed speech voices. The transcript stays visible, section
chunks are requested only after a user action, and nothing autoplays. AI output
never replaces the source.

## Module boundaries

- `proxy.ts`: optional whole-app basic auth with a health-endpoint bypass.
- `app/`: routes, page composition, and the `/api/extract`, `/api/ai`,
  `/api/speech`, `/api/transcribe`, `/api/describe-image`, and `/api/health`
  route handlers. `/voice`, `/captions`, `/signs`, `/communication`, and
  `/privacy` are client/server pages.
- `components/`: accessible UI for input, preferences, source views, voice
  ledger, captions, pictogram lookup, communication cards, and speech.
- `lib/api/`: request parsing, error mapping, and response construction.
- `lib/captions/`: Web Speech capability detection and language tags.
- `lib/communication/`: card bounds, stored-state validation, defaults, filtering,
  and local serialization.
- `lib/processing/`: text/PDF/OCR extraction, language detection, readability,
  speech chunking, and orchestration.
- `lib/ai/`: provider-neutral adaptation interface, OpenAI-compatible text
  adapter, a separate strict vision adapter for opt-in image descriptions, and
  source-preserving merge logic.
- `lib/stt/`: optional Groq Whisper transcription (server) and an English-only
  on-device Whisper worker (browser); audio is signature-checked, rate-limited
  separately, and never stored.
- `lib/export/`: browser-side Markdown/TXT/SRT/VTT export.
- `lib/tts/`: optional provider-neutral speech interface and Azure Speech adapter.
- `lib/voice/`: deterministic Bangla/English command parsing and the local ledger.
- `lib/signs/`: curated pictogram phrases, explicitly not BdSL media.
- `lib/validation/`: zod input, output, adaptation, speech, vision, and preference schemas.
- `lib/security/`: origin/basic-auth checks, upload sniffing, limits, filename
  sanitization, and rate limiting.
- `types/`: domain, preference, communication, and API types.
- `tests/`: unit, integration, and synthetic fixtures.
- `scripts/`: fixture generation and live API/UI smoke tests, plus the opt-in
  provider evaluation harness.

## Content intermediate representation

```ts
export type ContentSection = {
  id: string;
  heading?: string;
  originalText: string;
  simpleText?: string;
  keyPoints: string[];
  definitions: Array<{ term: string; explanation: string }>;
  imageDescriptions: Array<{ description: string; confidenceNote?: string; sourceRef?: string }>;
  sourceRefs: string[];
  uncertainties: string[];
};

export type ProcessedDocument = {
  id: string;
  language: "bn" | "en" | "und";
  title?: string;
  source: {
    kind: "text" | "pdf" | "image";
    filename?: string;
    mimeType?: string;
    byteSize?: number;
    pageCount?: number;
  };
  sections: ContentSection[];
  adaptation?: {
    status: "disabled" | "not_configured" | "complete" | "partial" | "failed";
    provider?: string;
    model?: string;
    warnings: string[];
  };
  report: {
    extractionStatus: "complete" | "partial" | "failed";
    generatedOutputs: string[];
    warnings: string[];
  };
};
```

This is a starting contract, not a guarantee that every input yields every field. Runtime-validate model and extraction outputs before rendering; preserve source references and uncertainty wherever possible. Do not overwrite source text with an adaptation.

## State and persistence

Start with guest/session-scoped in-memory processing where practical. Preferences
and custom communication cards may be stored locally only when users can
understand/reset them; they never need a server account. Add accounts, database,
and private object storage only after requirements, retention, deletion,
ownership, and access rules are specified. Never retain files longer than the
documented need. Avoid collecting sensitive personal information. The current
build has no document persistence; communication card text remains in the
browser. Optional provider egress is user-initiated and bounded.

## Provider interfaces

Keep OCR/vision, simplification, TTS, and STT behind small interfaces with explicit supported-language, timeout, size, and error behavior. Select providers only after checking current availability, Bangla quality, terms, pricing, retention, and latency. Credentials belong in server-only environment variables; client-side browser access to providers is prohibited unless specifically approved and safe. The Azure TTS adapter is implemented behind the server boundary but has not been selected through the evaluation gates. Browser speech is a local fallback, not a validated provider integration.

## Failure and observability

Use request IDs and coarse operational status without logging document contents, secrets, or unnecessary personal data. Map provider errors to safe user messages. Bound retries and processing time. Report partial extraction honestly. Do not log raw uploaded files or model prompts/responses by default.

## Deployment

Proposed deployment is a managed Next.js host with a separately configured
database/storage only if required. Before enabling public uploads, validate
origin/access controls, request limits, provider terms, rate controls, production
secrets, and deletion behavior. For multi-instance rate limiting, configure the
optional Upstash Redis REST store; without it, limits are per process and reset on
restart. The repository now includes optional basic auth, origin allowlisting,
security headers, a health endpoint, and a privacy notice. No public deployment,
live shared store, malware scan, or provider term review has been verified. See
[DEPLOYMENT.md](DEPLOYMENT.md). Deployment provider remains undecided.
