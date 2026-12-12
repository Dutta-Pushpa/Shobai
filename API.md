# API Contract — Extraction, Adaptation, and Speech (v1)

**Status:** Implemented extraction contract (Phase 2), optional AI text adaptation
(Phase 3), optional per-section server speech (Phase 5), opt-in AI image
description, and Phase 8 code-level request controls/health. The speech, Groq,
and vision adapters are implemented but have not been tested with a live provider,
Bangla voice, or human listening review. No public deployment is verified.

`POST /api/extract` validates input, extracts source text (including OCR for
image-only PDF pages), preserves page/section references, and returns a
runtime-validated `ProcessedDocument`. When the client sets `adapt: true` and a
server-side AI provider is configured, it also generates simplified text, key
points, and definitions. Extraction still succeeds when the provider is absent or
fails; the response reports the adaptation status. `GET /api/ai` reports whether
optional AI adaptation is available, `GET /api/speech` reports whether optional
server speech is configured, and `POST /api/speech` synthesizes one bounded
section chunk. `GET /api/describe-image` reports whether a vision model is
configured, and `POST /api/describe-image` describes one PNG/JPEG image after an
explicit user action. No request, image, or audio is stored.

## Request

### Pasted text — `application/json`

```json
{
  "kind": "text",
  "text": "Introduction\n\nShobai keeps numbers like 42.",
  "language": "en",
  "title": "Optional title",
  "adapt": false
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `kind` | `"text"` | Yes | Literal discriminator |
| `text` | string | Yes | 1–60,000 characters; at most 2 MB UTF-8 |
| `language` | `"bn"` \| `"en"` | Yes | Used for warnings, OCR, and generated language |
| `title` | string | No | At most 200 characters |
| `adapt` | boolean | No | Default `false`; sends extracted text to the configured AI provider when `true` |

### File — `multipart/form-data`

| Field | Type | Required | Rules |
|---|---|---|---|
| `file` | file | Yes | Exactly one file |
| `language` | `"bn"` \| `"en"` | Yes | Used for warnings, OCR, and generated language |
| `title` | string | No | At most 200 characters |
| `adapt` | `"true"` \| `"false"` | No | Default `false`; sends extracted text to the configured AI provider when `true` |

Supported formats are decided by **content sniffing**, not by the declared MIME
type:

| Format | Extensions | Declared MIME | Limits |
|---|---|---|---|
| PDF with a text layer | `.pdf` | `application/pdf` | 10 MB; 50 pages |
| Scanned PDF | `.pdf` | `application/pdf` | 10 MB; 50 pages; up to 10 OCR'd pages |
| PNG image | `.png` | `image/png` | 10 MB; 30 megapixels |
| JPEG image | `.jpg`, `.jpeg` | `image/jpeg` | 10 MB; 30 megapixels |

The extension, declared MIME type, and sniffed content must agree. PDF pages with
no text layer are rendered in-process and OCR'd with Tesseract (`eng` for English,
`ben+eng` for Bangla). OCR is limited to the first 10 image-only pages; longer
scans return a partial result with a warning. Images are OCR'd the same way.
Machine OCR text is always marked `partial` with an OCR warning.

### AI adaptation — opt-in

`adapt: true` asks the server to generate a simplified reading, key points, and
definitions. It is off by default because it can send extracted text outside the
Shobai server. When enabled, only extracted text is sent; uploaded files and OCR
images are not sent. The source text and source references are never overwritten.

The server uses an OpenAI-compatible chat-completions endpoint configured with
server-only variables:

| Variable | Purpose |
|---|---|
| `AI_API_URL` | Full HTTPS chat-completions URL, for example `https://provider.example/v1/chat/completions`; non-HTTPS URLs are treated as not configured |
| `AI_API_KEY` | Server-only bearer token |
| `AI_MODEL` | Provider model identifier |
| `AI_JSON_MODE` | Optional; set to `off` if the endpoint does not support JSON mode |

If any required variable is missing, extraction still succeeds and
`adaptation.status` is `not_configured`. Provider errors, timeouts, malformed
responses, and invalid fields also leave the source intact and set a non-success
adaptation status. AI image description is a separate opt-in endpoint; it never
replaces the extracted source text.

### AI availability — `GET /api/ai`

Returns non-secret capability information before the user opts in:

```json
{
  "ok": true,
  "requestId": "…",
  "ai": {
    "configured": true,
    "provider": "openai-compatible",
    "model": "provider-model-id"
  }
}
```

Without a complete AI configuration, `ai` is `{ "configured": false }`. The
endpoint never returns the provider URL, API key, prompts, or document text. The
reader checks it on load and disables the opt-in checkbox when no provider is
configured; source-only views remain available.

Adaptation limits are separate from extraction limits:

| Limit | Value |
|---|---|
| Source characters sent | 40,000 |
| Sections sent | 100 |
| Provider timeout | 18 seconds |
| Provider response characters | 400,000 |
| Key points per section | 8 |
| Definitions per section | 8 |

### Server speech — `GET /api/speech`

Returns non-secret capability information for the optional speech provider:

```json
{
  "ok": true,
  "requestId": "…",
  "speech": {
    "configured": true,
    "provider": "azure",
    "voices": {
      "bn": "bn-BD-NabanitaNeural",
      "en": "en-US-JennyNeural"
    }
  }
}
```

Without a complete speech configuration, `speech` is `{ "configured": false }`.
No key, endpoint credential, or provider error body is returned.

### Server speech — `POST /api/speech`

Synthesizes one section chunk after a user action. The client sends only the text
of that chunk; source documents are not persisted or re-uploaded.

```json
{
  "language": "bn",
  "text": "একটি সংক্ষিপ্ত অনুচ্ছেদ।",
  "sectionId": "section-1"
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `language` | `"bn"` \| `"en"` | Yes | Selects the configured voice |
| `text` | string | Yes | Non-empty; at most 4,000 characters |
| `sectionId` | string | No | At most 120 characters; used only for client traceability |

A successful response is `200` with `audio/mpeg`, `cache-control: no-store`,
`x-content-type-options: nosniff`, `x-request-id`, `x-speech-provider`, and
`x-speech-voice` headers. The client creates a temporary object URL and revokes it
when playback moves on or stops; the server does not store the audio.

The server uses Azure Speech when all of these server-only variables are set:

| Variable | Purpose |
|---|---|
| `TTS_PROVIDER` | Must be `azure` |
| `TTS_API_KEY` | Server-only Azure Speech key |
| `TTS_REGION` | Azure region used to build the endpoint |
| `TTS_VOICE_BN` | Optional; defaults to `bn-BD-NabanitaNeural` |
| `TTS_VOICE_EN` | Optional; defaults to `en-US-JennyNeural` |
| `TTS_ENDPOINT` | Optional HTTPS override for the synthesis endpoint |

The adapter builds escaped SSML from the supplied text. Text and voice values are
bounded and validated; arbitrary SSML is not accepted from the client. Without a
provider, the audio view falls back to browser speech and the transcript remains
available. A provider failure never removes the transcript.

Speech limits:

| Limit | Value |
|---|---|
| Characters per request | 4,000 |
| JSON request body | 64 KB |
| Provider timeout | 20 seconds |
| Client request timeout | 30 seconds |
| Returned audio | 8 MB |
| Rate limit | 120 requests per 10 minutes per client, in a separate bucket from extraction |

The speech endpoint returns JSON errors, not partial audio. The reader splits a
long section at sentence or word boundaries below the 4,000-character limit. A
failed request is shown as an error with a browser-speech fallback when available.
A rate-limit response tells the user to wait or switch to browser speech or the
transcript. No audio starts automatically.

### AI image description — `GET /api/describe-image`

Returns non-secret capability information for the optional vision provider:

```json
{
  "ok": true,
  "requestId": "7f0c2f6e-2f1b-4d7b-8e3a-2f6c1a9b4d21",
  "vision": {
    "configured": true,
    "provider": "openai-compatible",
    "model": "vision-model"
  }
}
```

Without a complete configuration, `vision` is `{ "configured": false }`. The
reader uses this to decide whether to show **Describe this image with AI**.

### AI image description — `POST /api/describe-image`

Accepts `multipart/form-data` with exactly one `file` (PNG or JPEG), a required
`language` (`bn` or `en`), and an optional `context` hint (≤ 500 characters).
The request runs only after the user presses the describe button; the image is
sent to the configured vision model and is not stored.

```json
{
  "ok": true,
  "requestId": "7f0c2f6e-2f1b-4d7b-8e3a-2f6c1a9b4d21",
  "description": {
    "summary": "A labelled diagram of a plant cell.",
    "details": ["The nucleus is in the centre."],
    "equations": [
      { "expression": "E = mc^2", "spoken": "E equals m c squared" }
    ],
    "labels": ["nucleus", "cell wall"],
    "uncertainties": ["One label is too blurry to read."]
  },
  "model": "vision-model"
}
```

The response is validated against a strict schema: unexpected keys, an empty
summary, or an invalid shape produce `502 VISION_FAILED`. The reader labels the
description **AI-generated**, keeps the extracted source text unchanged, and
appends the description to the document's `imageDescriptions` for the Source and
Audio-first views. The output is never presented as source text.

Vision limits:

| Limit | Value |
|---|---|
| Image size | 8 MB |
| Accepted types | PNG, JPEG |
| Optional context | 500 characters |
| Provider timeout | 25 seconds |
| Provider response body | 60,000 characters |
| Rate limit | 10 requests per 10 minutes per client, in a separate bucket |
| Configuration | `AI_API_URL`, `AI_API_KEY`, and a dedicated `AI_VISION_MODEL` |

`AI_VISION_MODEL` is deliberately separate from `AI_MODEL`, so an image is never
sent to a text-only model. If it is unset, the endpoint returns
`503 VISION_NOT_CONFIGURED` and the extraction views remain usable.

### Clarity feedback — `POST /api/feedback`

Accepts one bounded optional-feedback submission after a user action. The
endpoint never accepts document text or identity fields.

```json
{
  "rating": 5,
  "category": "reading-clarity",
  "comment": "The source labels made the generated text easier to check.",
  "context": {
    "surface": "reader",
    "mode": "reading",
    "language": "bn",
    "sourceKind": "text",
    "extractionStatus": "complete",
    "adaptationStatus": "disabled"
  }
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `rating` | integer | Yes | 1–5 |
| `category` | enum | Yes | `extraction`, `reading-clarity`, `cards`, `audio`, `accessibility`, `communication`, or `general` |
| `comment` | string | No | Trimmed; at most 500 characters |
| `context.surface` | enum | Yes | `reader`, `communication`, `settings`, `privacy`, or `general` |
| `context.mode` | enum | No | `source`, `reading`, `cards`, or `audio` |
| `context.language` | enum | No | `bn`, `en`, or `und` |
| `context.sourceKind` | enum | No | `text`, `pdf`, or `image` |
| `context.extractionStatus` | enum | No | `complete`, `partial`, or `failed` |
| `context.adaptationStatus` | enum | No | `disabled`, `not_configured`, `complete`, `partial`, or `failed` |

Unknown fields are rejected. The JSON body is capped at 16 KB, and the endpoint
uses its own rate-limit bucket. The response reports where the submission went:

```json
{
  "ok": true,
  "requestId": "7f0c2f6e-2f1b-4d7b-8e3a-2f6c1a9b4d21",
  "stored": "aggregate"
}
```

| `stored` | Meaning |
|---|---|
| `webhook` | The full payload, including the optional note and context, was accepted by an HTTPS `FEEDBACK_WEBHOOK_URL`. |
| `aggregate` | Only the rating and category counts were accepted by the configured Redis store. The note and context were not stored. |
| `none` | The request was accepted, but no feedback store is configured or storage failed. Nothing was saved. |

`FEEDBACK_WEBHOOK_URL` must use HTTPS. When both `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` are set, their URL must also use HTTPS. A note is free
text, so clients warn users not to include personal information. Feedback
responses and errors carry `cache-control: no-store`,
`x-content-type-options: nosniff`, and `x-request-id`.

### Ping — `GET /api/ping` (also `HEAD`)

A cheap liveness check for uptime monitors and the hosting platform. It returns
`{ "ok": true, "service": "shobai" }` with `cache-control: no-store`, loads no
PDF or OCR modules, and needs no credentials even when Basic authentication is on.
It writes one `[ping]` line (timestamp and truncated user agent, no IP address) to
the server log at most once a minute, so keep-alive traffic is visible in logs.
`/api/health` writes the same throttled line.

### Health — `GET /api/health`

Returns a bounded readiness payload. It verifies that the PDF, OCR, and canvas
modules load, and reports optional AI and speech capability without provider
URLs, secrets, document data, or rate-limit state. It remains available without
credentials when optional HTTP Basic authentication is enabled so a hosting
platform can probe it.

```json
{
  "ok": true,
  "service": "shobai",
  "status": "healthy",
  "checks": {
    "pdf": "ok",
    "ocr": "ok",
    "canvas": "ok"
  },
  "capabilities": {
    "ai": { "configured": false },
    "speech": { "configured": false }
  },
  "requestId": "7f0c2f6e-2f1b-4d7b-8e3a-2f6c1a9b4d21"
}
```

If a required module cannot load, the response uses HTTP `503` and
`status: "degraded"`. The response uses `cache-control: no-store` and
`x-content-type-options: nosniff`.

### Origin and access control

`POST /api/extract`, `POST /api/speech`, `POST /api/transcribe`,
`POST /api/describe-image`, and `POST /api/feedback` reject a supplied browser
`Origin` when it is neither the request's public origin nor an entry in
`ALLOWED_ORIGINS`. A rejected request returns `403 FORBIDDEN_ORIGIN` before rate
limiting or provider use. Requests without an `Origin` header are accepted, so
command-line clients and same-origin server calls continue to work.
The optional admin rate-limit reset endpoint also rejects a cross-site origin
after authentication succeeds.

The deployment may also enable optional whole-app HTTP Basic authentication with
`SHOBAI_BASIC_AUTH_USER` and `SHOBAI_BASIC_AUTH_PASSWORD`. If only one is set, the
proxy fails closed with a `503` configuration error. The health and ping endpoints are
excluded from this gate. Basic auth is a deployment control, not part of the JSON
API contract.

### Limits

| Limit | Value |
|---|---|
| File size | 10 MB |
| Pasted text | 60,000 characters / 2 MB UTF-8 |
| PDF pages | 50 |
| Scanned PDF pages sent to OCR | 10 |
| Rendered pixels per scanned PDF page | 8,000,000 |
| Image pixels | 30,000,000 |
| Sections per document | 300 |
| Characters per section | 12,000 |
| Server extraction timeout | 25 seconds |
| Concurrent file extractions per process | 2 active, 8 waiting; excess requests return `SERVER_BUSY` |
| Rate limit | 30 extraction/feedback requests per 10 minutes per client; 120 speech requests, 10 image-description requests, and 10 transcription requests per 10 minutes in separate buckets |

The rate limiter is in-memory and per process by default. Set
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to use a shared
Redis-compatible store across instances. The Upstash URL must use HTTPS. If the
shared store is unreachable, the limiter falls back to the per-process bucket so
requests are not all blocked; that weakens the limit during an outage. Extraction,
speech, and feedback have separate buckets, so a burst on one endpoint does not
consume another endpoint's quota.

The client key prefers `x-real-ip`, then uses the right-most (proxy-appended)
`x-forwarded-for` value. A deployment must strip client-supplied forwarding
headers at a trusted proxy; a direct client can spoof standard IP headers.

The raw request stream is capped before JSON or multipart parsing (about 2 MB for
JSON and 11 MB for multipart, including envelope overhead). This also applies
when a client omits `content-length`; a declared length over the cap is rejected
before the body is read.

## Success response — `200 OK`

```json
{
  "ok": true,
  "requestId": "7f0c2f6e-2f1b-4d7b-8e3a-2f6c1a9b4d21",
  "document": {
    "id": "doc-5a1c...",
    "language": "en",
    "title": "Example",
    "source": {
      "kind": "pdf",
      "filename": "example.pdf",
      "mimeType": "application/pdf",
      "byteSize": 1186,
      "pageCount": 2
    },
    "sections": [
      {
        "id": "section-1",
        "originalText": "Shobai extraction test page one.",
        "keyPoints": [],
        "definitions": [],
        "imageDescriptions": [],
        "sourceRefs": ["page:1"],
        "uncertainties": []
      }
    ],
    "adaptation": {
      "status": "disabled",
      "warnings": []
    },
    "report": {
      "extractionStatus": "complete",
      "generatedOutputs": [],
      "warnings": []
    }
  }
}
```

`adaptation.status` is `disabled` (not requested), `not_configured` (requested but
no provider), `complete`, `partial`, or `failed`. `generatedOutputs` lists the AI
fields present, such as `AI simplified text`, `AI key points`, and `AI
definitions`. `extractionStatus` is `complete`, `partial`, or `failed`; warnings
explain missing pages, OCR, language mismatch, or truncation. Source references
use `page:N`, `text:N`, or `image:N`, with `/part:N` for split sections.

When adaptation succeeds, each matching section can include generated fields, and
the document-level `adaptation` reports the result:

```json
{
  "sections": [
    {
      "id": "section-1",
      "originalText": "The dose is 42 mg. Do not exceed 42 mg.",
      "simpleText": "Take 42 mg as directed. Do not take more than 42 mg.",
      "keyPoints": ["The dose is 42 mg.", "Do not exceed 42 mg."],
      "definitions": [{ "term": "mg", "explanation": "milligram" }],
      "sourceRefs": ["text:1"],
      "uncertainties": []
    }
  ],
  "adaptation": {
    "status": "complete",
    "provider": "openai-compatible",
    "model": "provider-model",
    "warnings": []
  }
}
```

Generated fields are labelled in the UI. They are not source facts; the original
text and source references remain available. If generated simple text drops a
number found in the source, a section uncertainty note is added.

Responses carry `cache-control: no-store`, `x-content-type-options: nosniff`, and
an `x-request-id` header.

## Error response

```json
{
  "ok": false,
  "requestId": "7f0c2f6e-2f1b-4d7b-8e3a-2f6c1a9b4d21",
  "error": {
    "code": "NO_TEXT",
    "message": "No readable text was found.",
    "nextStep": "No readable text was found after text extraction and OCR. Try a clearer, higher-resolution scan, upload the page as a PNG/JPEG image, or paste the text instead."
  }
}
```

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `INVALID_REQUEST` | Malformed JSON, fields, or content type |
| 400 | `EMPTY_INPUT` | Empty text or file |
| 413 | `TEXT_TOO_LARGE` | Pasted text over the limit |
| 413 | `FILE_TOO_LARGE` | File over 10 MB |
| 415 | `UNSUPPORTED_FILE_TYPE` | Extension not on the allowlist |
| 415 | `FILE_TYPE_MISMATCH` | Bytes, extension, or declared MIME disagree |
| 422 | `IMAGE_TOO_LARGE` | Image over the pixel limit |
| 422 | `CORRUPT_FILE` | PDF or image could not be parsed |
| 422 | `ENCRYPTED_PDF` | Password-protected PDF |
| 422 | `TOO_MANY_PAGES` | PDF over 50 pages |
| 422 | `NO_TEXT` | No readable text after text extraction and OCR |
| 403 | `FORBIDDEN_ORIGIN` | Browser origin is not allowed to call the processing APIs |
| 429 | `RATE_LIMITED` | Request limit reached; see `retry-after` |
| 413 | `SPEECH_TOO_LARGE` | Speech text or request body over the limit |
| 413 | `VISION_TOO_LARGE` | Image-description request or image over the 8 MB limit |
| 502 | `SPEECH_FAILED` | Speech provider failed or returned invalid audio |
| 502 | `VISION_FAILED` | Vision provider failed or returned an unusable description |
| 503 | `OCR_UNAVAILABLE` | OCR worker or language data unavailable |
| 503 | `SERVER_BUSY` | Too many file extractions are active or queued; retry shortly |
| 503 | `SPEECH_NOT_CONFIGURED` | Speech requested without a complete provider configuration |
| 503 | `VISION_NOT_CONFIGURED` | Image description requested without a vision model |
| 504 | `TIMEOUT` | Extraction exceeded 25 seconds |
| 504 | `SPEECH_TIMEOUT` | Speech provider exceeded 20 seconds |
| 504 | `VISION_TIMEOUT` | Vision provider exceeded 25 seconds |
| 500 | `INTERNAL` | Unexpected failure or invalid internal output |

AI provider failure is not returned as an HTTP error when extraction succeeded.
The request returns `200` with `adaptation.status` set to `failed`,
`not_configured`, or `partial`, an empty or partial set of generated fields, and
the source intact.

## Security and privacy behavior

- Uploads are untrusted data. No uploaded content is executed or treated as
  instructions. No external URLs are fetched.
- Type checks use file signatures; the client's MIME type is advisory only.
- The raw body stream is capped before parsing, so a missing `content-length`
  cannot force unbounded buffering.
- Filenames are sanitized for display (path separators, control characters, and
  bidi overrides removed).
- PDF JavaScript is not executed. The page count is checked before extraction.
  Image-only pages are rendered in-process for OCR; no external URL is fetched.
- Document text, prompts, and file bytes are not logged.
- Cross-site browser origins are rejected on the POST endpoints unless explicitly
  allowlisted; optional deployment basic auth can gate the whole app.
- Responses carry CSP, frame-denial, MIME-sniffing, referrer, permissions, and
  cross-origin policies from `next.config.ts`. The CSP allows inline Next.js
  scripts and styles; it is not a nonce-based strict policy.
- AI adaptation is opt-in. When `adapt: true`, extracted text is sent to the
  configured server-side provider; uploaded files and OCR images are not sent.
  Provider retention and processing terms apply and must be reviewed before
  enabling a provider.
- AI output is runtime-validated. The model cannot overwrite `originalText`,
  source references, headings, or extraction warnings. Unknown fields and
  oversized arrays are rejected.
- AI output is treated as untrusted. Numeric omissions are surfaced as
  uncertainty notes, and provider error bodies are not returned to the client.
- Server speech is user-initiated and bounded per section chunk. The client cannot
  choose an arbitrary voice or SSML. Speech provider credentials remain
  server-side, and provider error bodies are not returned.
- Content and synthesized audio are held in memory for the request only. Tesseract
  caches language data (not document content) under the operating system's
  temporary directory.
- OCR workers are reused and requests are serialized per language. Scanned PDF
  pages are rendered and OCR'd sequentially, up to the 10-page OCR cap.
- The 25-second timeout stops waiting, but an underlying parser or OCR worker may
  finish in the background.

## Versioning

This is contract v1. The optional `adapt` request field and `adaptation` response
object, plus the separate `/api/speech` endpoints, are additive; without them,
extraction behavior is unchanged. Unknown response fields are rejected by the
runtime schema. Changing fields, limits, or error codes requires updating this
file, the shared types, validation schemas, and tests in the same change.
