# Architecture — Shobai

**Status:** Proposed modular-monolith architecture. Decisions are provisional until dependencies are tested.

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

## Suggested module boundaries

- `app/`: routes, page composition, route handlers.
- `components/`: accessible UI for input, preferences, mode switch, audio, cards, report.
- `lib/processing/`: text/PDF/image extraction, isolated from UI and provider-specific logic.
- `lib/ai/`: provider-neutral interfaces, server-side model/TTS/STT adapters; never import secret-bearing modules into client components.
- `lib/validation/`: input constraints and runtime IR validation (for example Zod or equivalent).
- `lib/security/`: upload checks, access policy, limits, and safe error mapping.
- `types/`: domain and preference types.
- `tests/`: unit, integration, and accessibility coverage.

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

Keep OCR/vision, simplification, TTS, and STT behind small interfaces with explicit supported-language, timeout, size, and error behavior. Select providers only after checking current availability, Bangla quality, terms, pricing, retention, and latency. Credentials belong in server-only environment variables; client-side browser access to providers is prohibited unless specifically approved and safe.

## Failure and observability

Use request IDs and coarse operational status without logging document contents, secrets, or unnecessary personal data. Map provider errors to safe user messages. Bound retries and processing time. Report partial extraction honestly. Do not log raw uploaded files or model prompts/responses by default.

## Deployment

Proposed deployment is a managed Next.js host with a separately configured database/storage only if required. Before enabling uploads, validate private access, short-lived links, request limits, deletion, rate controls, and production secrets. Deployment provider remains undecided.
