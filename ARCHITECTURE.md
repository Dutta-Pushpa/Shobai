# Architecture — Shobai

**Status:** Modular-monolith architecture implemented through Phase 2 (source
extraction), plus source-preserving Reading, source-derived Cards, and
browser-speech Audio-first views. AI/TTS adapters and validated server-side speech
are not implemented. Decisions remain provisional until provider dependencies are
tested.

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
  ├─ call provider-neutral AI adapter (server only)
  ├─ validate response against schema
  └─ return structured result + warnings
       ↓
Content IR → simplified reading | cards | transcript/audio | report
```

Treat all uploaded documents and extracted text as untrusted data, never as instructions. Do not fetch arbitrary URLs in the MVP. If URL import is later added, block private/loopback/link-local and metadata ranges, restrict schemes/redirects, and enforce time/size limits.

**Implemented path (Phases 0–2 and source views):**

```text
Browser reader/settings
  → POST /api/extract (JSON text or multipart file)
  → rate limit + content-type + byte/page/pixel validation
  → signature sniffing and extension/MIME cross-check
  → text split | PDF page extraction | scanned-page rendering + Tesseract OCR
  → build ProcessedDocument with source references and warnings
  → runtime-validate with zod
  → return source + report (no AI call, no persistence)
  → client Source / Reading / Cards / Audio-first views
```

The Reading and Cards views are derived from the returned source on the client;
they do not call AI. Audio-first uses the browser's installed speech voices and
does not autoplay. No audio is synthesized on the server.

## Module boundaries

- `app/`: routes, page composition, and the `POST /api/extract` route handler.
- `components/`: accessible UI for input, preferences, source views, and browser speech.
- `lib/api/`: request parsing, error mapping, and response construction.
- `lib/processing/`: text/PDF/OCR extraction, language detection, readability
  helpers, and orchestration.
- `lib/ai/`: reserved for provider-neutral model/TTS/STT adapters (not implemented).
- `lib/validation/`: zod input, output, and preference schemas.
- `lib/security/`: upload sniffing, limits, filename sanitization, and rate limiting.
- `types/`: domain, preference, and API types.
- `tests/`: unit, integration, and synthetic fixtures.
- `scripts/`: fixture generation and live API/UI smoke tests.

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
  sections: ContentSection[];
  report: {
    extractionStatus: "complete" | "partial" | "failed";
    generatedOutputs: string[];
    warnings: string[];
  };
};
```

This is a starting contract, not a guarantee that every input yields every field. Runtime-validate model and extraction outputs before rendering; preserve source references and uncertainty wherever possible. Do not overwrite source text with an adaptation.

## State and persistence

Start with guest/session-scoped in-memory processing where practical. Preferences may be stored locally only when users can understand/reset them. Add accounts, database, and private object storage only after requirements, retention, deletion, ownership, and access rules are specified. Never retain files longer than the documented need. Avoid collecting sensitive personal information.

## Provider interfaces

Keep OCR/vision, simplification, TTS, and STT behind small interfaces with explicit supported-language, timeout, size, and error behavior. Select providers only after checking current availability, Bangla quality, terms, pricing, retention, and latency. Credentials belong in server-only environment variables; client-side browser access to providers is prohibited unless specifically approved and safe. Browser speech is a local fallback, not a validated provider integration.

## Failure and observability

Use request IDs and coarse operational status without logging document contents, secrets, or unnecessary personal data. Map provider errors to safe user messages. Bound retries and processing time. Report partial extraction honestly. Do not log raw uploaded files or model prompts/responses by default.

## Deployment

Proposed deployment is a managed Next.js host with a separately configured database/storage only if required. Before enabling uploads, validate private access, short-lived links, request limits, deletion, rate controls, and production secrets. For multi-instance rate limiting, configure the optional Upstash Redis REST store; without it, limits are per process. Deployment provider remains undecided.
