# API Contract — Source Extraction (v1)

**Status:** Implemented extraction contract (Phase 2). AI transformation,
server-side speech, and image-description endpoints do not exist yet.

The only processing endpoint is `POST /api/extract`. It validates input, extracts
source text (including OCR for image-only PDF pages), preserves page/section
references, and returns a runtime-validated `ProcessedDocument`. It does not call
an AI provider, generate adaptations, synthesize audio, or store the request.

## Request

### Pasted text — `application/json`

```json
{
  "kind": "text",
  "text": "Introduction\n\nShobai keeps numbers like 42.",
  "language": "en",
  "title": "Optional title"
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `kind` | `"text"` | Yes | Literal discriminator |
| `text` | string | Yes | 1–60,000 characters; at most 2 MB UTF-8 |
| `language` | `"bn"` \| `"en"` | Yes | Used for warnings and OCR |
| `title` | string | No | At most 200 characters |

### File — `multipart/form-data`

| Field | Type | Required | Rules |
|---|---|---|---|
| `file` | file | Yes | Exactly one file |
| `language` | `"bn"` \| `"en"` | Yes | Used for warnings and OCR |
| `title` | string | No | At most 200 characters |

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
| Rate limit | 30 requests per 10 minutes per client |

The rate limiter is in-memory and per process by default. Set
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to use a shared
Redis-compatible store across instances. If the shared store is unreachable, the
limiter falls back to the per-process bucket so requests are not all blocked; that
weakens the limit during an outage. The client key comes from `x-forwarded-for` or
`x-real-ip`; a deployment must set these through a trusted proxy, because a direct
client can spoof them.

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
    "report": {
      "extractionStatus": "complete",
      "generatedOutputs": [],
      "warnings": []
    }
  }
}
```

`generatedOutputs` stays empty until the AI phase. `extractionStatus` is
`complete`, `partial`, or `failed`; warnings explain missing pages, OCR, language
mismatch, or truncation. Source references use `page:N`, `text:N`, or `image:N`,
with `/part:N` for split sections.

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
| 429 | `RATE_LIMITED` | Request limit reached; see `retry-after` |
| 503 | `OCR_UNAVAILABLE` | OCR worker or language data unavailable |
| 504 | `TIMEOUT` | Extraction exceeded 25 seconds |
| 500 | `INTERNAL` | Unexpected failure or invalid internal output |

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
- Content is held in memory for the request only. Tesseract caches language data
  (not document content) under the operating system's temporary directory.
- OCR workers are reused and requests are serialized per language. Scanned PDF
  pages are rendered and OCR'd sequentially, up to the 10-page OCR cap.
- The 25-second timeout stops waiting, but an underlying parser or OCR worker may
  finish in the background.

## Versioning

This is contract v1. Unknown response fields are rejected by the runtime schema.
Changing fields, limits, or error codes requires updating this file, the shared
types, validation schemas, and tests in the same change.
