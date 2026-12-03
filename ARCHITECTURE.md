# Architecture — Shobai

**Status:** Modular-monolith architecture implemented through the Phase 5 code
path: source extraction, optional server-side AI text adaptation, source-preserving
Reading, source-derived/AI Cards, and Audio-first with optional Azure server speech
or browser-speech fallback. No live AI or speech provider is configured or
quality-validated. Decisions remain provisional until provider dependencies are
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
  ├─ optionally call provider-neutral AI adapter (server only; opt-in)
  ├─ validate any generated response against schema
  └─ return structured result + warnings
       ↓
Content IR → simplified reading | cards | transcript/audio | report
```

Treat all uploaded documents and extracted text as untrusted data, never as instructions. Do not fetch arbitrary URLs in the MVP. If URL import is later added, block private/loopback/link-local and metadata ranges, restrict schemes/redirects, and enforce time/size limits.

**Implemented path (Phases 0–5 code):**

```text
Browser reader/settings
  → POST /api/extract (JSON text or multipart file)
  → rate limit + content-type + byte/page/pixel validation
  → signature sniffing and extension/MIME cross-check
  → text split | PDF page extraction | scanned-page rendering + Tesseract OCR
  → build ProcessedDocument with source references and warnings
  → runtime-validate with zod
  → if adapt=true and a server-side provider is configured:
      bounded prompt → provider → strict schema validation → merge generated fields
  → return source + optional adaptations + truthful report (no persistence)
  → client Source / Reading / Cards / Audio-first views
  → if server speech is configured, GET /api/speech status and POST one section
    chunk at a time → Azure Speech → audio/mpeg returned in memory
```

Reading and Cards use validated generated fields when present and fall back to
source-preserving/source-derived views when AI is off, not configured, partial, or
failed. Audio-first uses the configured server voice when available and otherwise
uses the browser's installed speech voices. The transcript stays visible, section
chunks are requested only after a user action, and nothing autoplays. AI output
never replaces the source.

## Module boundaries

- `app/`: routes, page composition, and the `POST /api/extract` and `/api/speech`
  route handlers.
- `components/`: accessible UI for input, preferences, source views, and
  server/browser speech.
- `lib/api/`: request parsing, error mapping, and response construction.
- `lib/processing/`: text/PDF/OCR extraction, language detection, readability,
  speech chunking, and orchestration.
- `lib/ai/`: provider-neutral adaptation interface, OpenAI-compatible text
  adapter, strict response schema, and source-preserving merge logic. Image
  descriptions and STT are not implemented.
- `lib/tts/`: optional provider-neutral speech interface and Azure Speech adapter.
- `lib/validation/`: zod input, output, adaptation, speech, and preference schemas.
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

Start with guest/session-scoped in-memory processing where practical. Preferences may be stored locally only when users can understand/reset them. Add accounts, database, and private object storage only after requirements, retention, deletion, ownership, and access rules are specified. Never retain files longer than the documented need. Avoid collecting sensitive personal information.

## Provider interfaces

Keep OCR/vision, simplification, TTS, and STT behind small interfaces with explicit supported-language, timeout, size, and error behavior. Select providers only after checking current availability, Bangla quality, terms, pricing, retention, and latency. Credentials belong in server-only environment variables; client-side browser access to providers is prohibited unless specifically approved and safe. The Azure TTS adapter is implemented behind the server boundary but has not been selected through the evaluation gates. Browser speech is a local fallback, not a validated provider integration.

## Failure and observability

Use request IDs and coarse operational status without logging document contents, secrets, or unnecessary personal data. Map provider errors to safe user messages. Bound retries and processing time. Report partial extraction honestly. Do not log raw uploaded files or model prompts/responses by default.

## Deployment

Proposed deployment is a managed Next.js host with a separately configured database/storage only if required. Before enabling uploads, validate private access, short-lived links, request limits, deletion, rate controls, and production secrets. For multi-instance rate limiting, configure the optional Upstash Redis REST store; without it, limits are per process. Deployment provider remains undecided.
