<p align="center">
  <img src="public/brand/shobai-mark-128.png" alt="Shobai logo" width="88" height="88" />
</p>

<h1 align="center">Shobai (সবাই)</h1>

<p align="center"><strong>One world. Different ways to access it.</strong></p>

<p align="center">
  A source-first accessibility web app that turns text, PDFs, images, and speech into the format each person needs, in Bangla and English, with no account and no stored documents.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#privacy-and-security">Privacy</a> ·
  <a href="#testing-and-quality">Testing</a>
</p>

<p align="center">
  <img src="docs/screenshots/home-desktop.png" alt="Shobai home page in light theme: headline 'One world. Different ways to access it.', an Extract source text button, and a 'How Shobai works' panel listing supported inputs including audio." width="100%" />
</p>

---

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Feature roadmap](#feature-roadmap)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Quick start](#quick-start)
- [Usage](#usage)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Browser support and permissions](#browser-support-and-permissions)
- [Privacy and security](#privacy-and-security)
- [BdSL media licensing and verification policy](#bdsl-media-licensing-and-verification-policy)
- [Testing and quality](#testing-and-quality)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Overview

Notices, forms, prescriptions and school material usually arrive in one fixed format. Some people need it simpler, some need to hear it, and some need bigger text or a calmer screen. Shobai lets the reader choose, without asking for an account or a disability label.

What makes Shobai different:

- **The source always stays visible.** Every section keeps a `page:N`, `text:N`, or `image:N` reference, and AI output is labelled and kept apart from the original. AI can never overwrite source text.
- **It's honest about limits.** Low OCR confidence, dropped numbers in AI text, missing voices and unconfigured providers are all reported, not hidden.
- **Nothing is stored on the server.** Documents and audio are processed in memory. Preferences and communication cards stay in the browser.
- **It works with zero API keys.** Extraction, OCR, the four reader views, browser speech and communication cards all run without any external service. AI, server speech and server transcription are optional add-ons.

Built for the **TechArenaX Vibe Coding Challenge, Season 01** (theme: *Empower People*; category: *Accessibility & Digital Inclusion*).

## Screenshots

All screenshots are taken from the running app with the bundled sample documents (`node scripts/capture-screenshots.mjs`).

| Reader, Cards view (dark theme) | Audio input on a phone |
|---|---|
| <img src="docs/screenshots/reader-cards-dark.png" alt="Reader showing the Bangla sample 'স্বাস্থ্য ও সেবা নির্দেশিকা' in the Cards view in dark theme, with Copy source, Share, Download or print, and Quick reading adjustments buttons, and two source cards each tagged with its text block reference." width="100%" /> | <img src="docs/screenshots/reader-audio-mobile.png" alt="Reader on a phone with the Audio input selected, showing an audio file picker, a Record with microphone button, and a note about on-device transcription." width="320" /> |

## Features

### Reading and extraction

- **Source-first extraction.** Accepts pasted text (60,000 characters), text-layer PDFs (10 MB, 50 pages), scanned PDFs (up to 10 OCR'd pages), and PNG/JPEG images, with English and Bangla OCR (Tesseract).
- **Four views of one document.** Switch between **Source**, **Reading**, **Cards** and **Audio-first** without uploading again.
- **Many ways in.** Drag and drop a file, **paste a screenshot** with Ctrl+V or ⌘V, take a photo with a phone camera, or upload or **record audio**.
- **Export and share.** Copy the source text, download it as Markdown or plain text, print, or use the device's **share sheet** where the browser supports it.

### Optional AI adaptation

- Simplified text, key points and definitions, generated only when the user opts in and the server has a provider configured.
- Two **reading levels**, *Simple* and *Very simple*, chosen in Preferences.
- Built for reliability. Long documents are split into batches. Failed calls are retried once. A section that drops a number or a "not" is sent back once to be repaired.
- Every result is checked for numbers the source doesn't contain, output in the wrong script, and "simplified" text that isn't actually easier to read. Each problem is shown as a labelled note.
- See [AI_SPEC.md](AI_SPEC.md) for the full pipeline.

### Listening and speaking

- **Audio-first view:** shows the full transcript, highlights the section being read, never autoplays, and keeps the screen awake during playback.
- **Optional Azure server speech:** used when configured. Otherwise the browser's own voices are used.
- **Audio transcription:** upload a file or record from the microphone.
  - When Groq Whisper is configured, the audio is sent to Groq only after the user ticks a consent box.
  - Otherwise, English audio can be transcribed experimentally on the device.
  - The transcript can be edited, downloaded as TXT, SRT or VTT, or used as source text.
- **Communication cards:** preset Bangla and English quick phrases, plus up to 40 custom cards stored only in this browser.

### Access modules

- **AI image description (opt-in):** for a PNG/JPEG upload, the reader can send the image to a configured vision model and show a structured summary, layout notes, spoken equations, visible labels and uncertainty notes. The description is labelled AI-generated, added to the document IR, and never replaces the extracted source text.
- **Voice ledger:** say a sale or purchase in Bangla or English, check the parsed intent, item, quantity, unit and amount, then save it to a ledger in this browser. Parsing is deterministic, missing fields are listed, and a spoken read-back confirms the save. It is a notebook, not accounting software.
- **Near-live captions:** the browser's Web Speech API shows large, near-live Bangla or English text where supported. A recorded transcription fallback uses Groq (with consent) or on-device English Whisper. Captions are labelled near-live, not certified real-time.
- **Sign and pictogram lookup:** 18 curated pictogram phrases with Bangla and English labels, search, category filters and read-aloud. Each card can show a privacy-enhanced `youtube-nocookie.com` reference embed (no autoplay, explicit start/end timestamps, loaded only when online) and links out to the Ishaara.ai BdSL dictionary. A local `<video>` player with WebVTT captions is wired behind a strict four-field review gate, so a licensed offline clip can replace the embed without UI changes. This is a visual phrase lookup, explicitly **not** Bangla Sign Language and **not** a sign-language translator; no Deaf-reviewed local clip is referenced in this build, and offline or blocked media falls back to the pictogram.

### Comfort and accessibility

- **Preferences:** larger text, more spacing, high contrast, reduced clutter, keyboard-first hints, **reduce motion**, a default view, a language, and a System, Light or Dark theme. They are stored locally, and the theme is applied before the first paint so the page never flashes.
- **Bangla and English interface:** every visible string has a Bangla translation, and a test enforces it.
- **Accessibility built in:** keyboard support everywhere, visible focus, 44 px touch targets, layout that reflows down to 320 px, 200% text zoom, forced-colours support, and no animation when the user asks for reduced motion.
- **Installable:** a web app manifest with PNG and maskable icons and shortcuts to the Reader and Cards.
- **Feedback built in:** clarity ratings, suggestions, bug reports and feature requests, plus an optional two-question survey. None of them include document text.

## Feature roadmap

Features were ranked by user value against cost and how well they fit the privacy rules. Everything marked **Shipped** is in this build.

| Priority | Feature | Status |
|---|---|---|
| High | Record audio from the microphone for transcription (MediaRecorder) | **Shipped** |
| High | Paste screenshots or PDFs straight into the reader | **Shipped** |
| High | AI reading-level control (Simple / Very simple) | **Shipped** |
| High | Reliable AI pipeline: batching, retry, repair, quality flags | **Shipped** |
| High | Reduce-motion preference that works on top of the OS setting | **Shipped** |
| Medium | Share via the system share sheet (Web Share API) | **Shipped** |
| Medium | Keep the screen awake while audio is read aloud (Screen Wake Lock) | **Shipped** |
| Medium | Installable app: PNG and maskable icons, theme colour, shortcuts | **Shipped** |
| High | AI image description for uploaded diagrams and equations (opt-in, vision model) | **Shipped** (requires `AI_VISION_MODEL`) |
| High | Deterministic voice ledger with confirm-before-save and read-back | **Shipped** |
| High | Near-live browser captions with recorded transcription fallback | **Shipped** (browser support varies) |
| Medium | Searchable pictogram phrase lookup with privacy-enhanced YouTube reference embeds | **Shipped** |
| High | Local `<video>` player with strict licence/reviewer/gloss gating and offline fallback | **Shipped** (no reviewed clips yet) |
| Medium | Show AI sections as they finish, instead of all at the end | Planned |
| Medium | Text-to-speech number and unit expansion for Bangla ("৪২ মিগ্রা" → "বিয়াল্লিশ মিলিগ্রাম") | Planned |
| Medium | Image clean-up before OCR (greyscale, contrast, straightening) | Planned |
| Low | Offline mode with a service worker | Deferred: extraction needs the server, and caching documents conflicts with the no-storage rule |
| Low | Reviewed BdSL sign clips and a Deaf-led review workflow | Deferred: needs licensing and a qualified reviewer; no reviewed clips are bundled |
| Low | Full-sentence sign-language recognition or translation | Out of scope: technically fragile and ethically risky; not claimed anywhere |

## Technology stack

| Layer | Technology | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router), **React 19**, **TypeScript** | Server route handlers and accessible client UI in one modular codebase |
| Validation | **zod 4** | Strict runtime schemas for every request, response, AI output and preference |
| PDF | **unpdf** (PDF.js) + **@napi-rs/canvas** | Text-layer extraction and in-process rendering of scanned pages |
| OCR | **tesseract.js** with bundled `eng` and `ben` data | Bangla and English OCR without a cloud service |
| On-device speech-to-text | **@huggingface/transformers** (Whisper in a Web Worker) | Experimental English fallback that never leaves the device |
| Optional providers | OpenAI-compatible chat API · Azure Speech · Groq Whisper | AI adaptation, server speech, server transcription |
| BdSL reference media | `youtube-nocookie.com` embeds + HTML `<video>` + WebVTT | Privacy-enhanced online references and an offline-ready player without bundling unlicensed clips |
| Rate limiting | In-memory, or Upstash Redis REST | Per-client limits across instances |
| Styling | Plain CSS with design tokens | No UI framework; light, dark and high-contrast themes; motion that respects reduced-motion settings |
| Quality | **Vitest**, **ESLint**, **tsc**, **playwright-core**, **axe-core** | Unit and integration tests, headless browser checks, WCAG checks |

## Architecture

Shobai is a small modular monolith. The browser holds everything personal. The server is stateless and treats every upload and every model response as untrusted data.

```mermaid
flowchart TB
  subgraph Browser["Browser (React 19 client)"]
    UI["Pages: Home · Reader · Voice · Captions · Signs · Communication · Preferences · Privacy"]
    Views["Reader views<br/>Source · Reading · Cards · Audio-first"]
    Local[("localStorage<br/>preferences · cards · voice ledger")]
    BAPI["Browser APIs<br/>MediaRecorder · Web Speech<br/>Clipboard · Web Share · Wake Lock<br/>speechSynthesis"]
    Whisper["On-device Whisper<br/>(Web Worker, English)"]
    UI --> Views
    UI <--> Local
    Views --> BAPI
    UI --> Whisper
  end

  subgraph Edge["Security boundary (proxy.ts + next.config.ts)"]
    CSP["Per-request nonce CSP<br/>Permissions-Policy · security headers"]
    Auth["Optional Basic auth"]
  end

  subgraph Server["Next.js route handlers (Node, stateless)"]
    Guard["Origin check · rate limit<br/>stream byte caps · magic-byte sniffing"]
    Extract["/api/extract<br/>text · PDF · OCR → ProcessedDocument"]
    Adapt["AI pipeline (lib/ai)<br/>batch → retry → repair → quality checks"]
    Speech["/api/speech<br/>escaped SSML, one chunk at a time"]
    Trans["/api/transcribe<br/>audio sniff + duration cap"]
    Vision["/api/describe-image<br/>image sniff + vision model"]
    Feedback["/api/feedback<br/>no document text"]
    Guard --> Extract --> Adapt
    Guard --> Speech
    Guard --> Trans
    Guard --> Vision
    Guard --> Feedback
  end

  subgraph Providers["Optional external providers (off by default)"]
    LLM["OpenAI-compatible LLM"]
    VisionModel["OpenAI-compatible vision model"]
    Azure["Azure Speech"]
    Groq["Groq Whisper"]
    YouTube["YouTube nocookie<br/>(BdSL reference embeds)"]
    Store["Webhook / Upstash<br/>(feedback, rate limits)"]
  end

  Browser -- "HTTPS JSON / multipart" --> Edge --> Server
  Browser -. "reference embeds on /signs, never autoplay" .-> YouTube
  Adapt -. "extracted text only, after opt-in" .-> LLM
  Vision -. "one image, after an explicit action" .-> VisionModel
  Speech -. "one section, after Play" .-> Azure
  Trans -. "audio, after consent" .-> Groq
  Feedback -.-> Store
  Server -- "validated ProcessedDocument<br/>(no-store)" --> Browser
```

### How a document flows through the system

1. **Input.** The reader sends pasted text as JSON or a file as multipart form data. Audio goes to `/api/transcribe` first, and the edited transcript comes back as text.
2. **Guarding.** The request's origin is checked, the client is rate-limited by a hashed key, the body is capped while it streams in, and the file's real type is checked from its first bytes against its extension and declared type.
3. **Extraction.** The text is split into sections. PDF pages are read from their text layer, and pages that are only images are rendered and run through OCR. The result is one zod-validated `ProcessedDocument`, with source references and warnings.
4. **Optional adaptation and description.** When the user opts in, the AI provider receives only the section text, wrapped as data. If the user presses **Describe this image with AI**, the uploaded image goes to the configured vision model and its strict JSON result is added to the same document as labelled, non-source content. Output is validated, merged by section ID, and checked.
5. **Presentation.** All four views render from the same document. Speech, copying, sharing and downloads happen in the browser, and nothing is stored on the server. The voice ledger and communication cards store only in this browser.

The Content IR, error model and data flows are documented in [ARCHITECTURE.md](ARCHITECTURE.md).

## Quick start

**Prerequisites:** Node.js **20.9+** (tested on 24.13) and npm. Chrome or Edge is only needed for the browser test suite.

```bash
git clone https://github.com/Dutta-Pushpa/Shobai.git
cd Shobai
npm install
npm run dev
```

Open <http://localhost:3000>. No API keys are needed.

To turn on optional providers, copy the template and fill in only what you need:

```bash
cp .env.example .env.local        # PowerShell: Copy-Item .env.example .env.local
```

To run a production build:

```bash
npm run build
npm run start
```

To check the install, open `http://localhost:3000/api/health`. It should report `"status": "healthy"`, with `pdf`, `ocr` and `canvas` all `"ok"`.

## Usage

1. **Reader (`/reader`).**
   - Choose **Paste text**, **PDF or photo**, or **Audio**.
   - Try **Try Bangla sample**, drop a file, paste a screenshot, take a photo, or record from the microphone.
   - Optionally tick **Generate AI adaptations**, then press the button.
   - For a PNG/JPEG diagram, press **Describe this image with AI** after extraction when a vision model is configured.
2. **Switch views.** Use the Source, Reading, Cards and Audio-first tabs, or the arrow keys. **Aa** changes text size and spacing for this document only.
3. **Take it with you.** Copy, Share, download (Markdown or text), or print. Transcripts can be downloaded as TXT, SRT or VTT.
4. **Voice ledger (`/voice`).** Say or type a sale or purchase, check the parsed fields, save it, and hear the confirmation. Entries stay in this browser.
5. **Captions (`/captions`).** Start near-live browser captions, or record a phrase and transcribe it when live recognition is unavailable.
6. **Sign lookup (`/signs`).** Search a pictogram phrase, read it aloud, play its privacy-enhanced YouTube reference clip when online, or open the phrase in the Ishaara.ai dictionary. Offline, blocked, or failed media falls back to the pictogram. This is not a sign-language translator.
7. **Preferences (`/settings`).** Choose the theme, text size, spacing, contrast, reduce motion, AI reading level and default view. Changes apply immediately and are saved on this device.
8. **Communication (`/communication`).** Show a quick phrase full screen or read it aloud, and add your own cards.

## Configuration

All variables are server-only. **Never use the `NEXT_PUBLIC_` prefix for secrets.** The full template is in [`.env.example`](.env.example), and production guidance is in [DEPLOYMENT.md](DEPLOYMENT.md).

| Group | Variables | Notes |
|---|---|---|
| AI adaptation | `AI_API_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_JSON_MODE` (`on` / `schema` / `off`) | An HTTPS OpenAI-compatible endpoint. If unset, the reader stays source-only. |
| AI image description | `AI_VISION_MODEL` (reuses `AI_API_URL` and `AI_API_KEY`) | A vision-capable model that accepts OpenAI-compatible `image_url` content. Deliberately separate from `AI_MODEL`. If unset, the reader shows "not configured" and OCR text still works. |
| Server speech | `TTS_PROVIDER=azure`, `TTS_API_KEY`, `TTS_REGION`, `TTS_VOICE_BN`, `TTS_VOICE_EN`, `TTS_ENDPOINT` | If unset, the browser's voices are used. |
| Transcription | `GROQ_API_KEY` | Server Whisper, used only after the user consents. |
| On-device transcription | `SHOBAI_BROWSER_TRANSCRIPTION` (`on` by default) | `off` removes the Whisper model hosts and `wasm-unsafe-eval` from the CSP, and the reader then says no on-device fallback exists. |
| Feedback | `FEEDBACK_WEBHOOK_URL`, or Upstash for counts only | With neither, feedback can only be downloaded as a file. |
| Rate limits | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared limits across instances. Otherwise limits are kept in each process's memory. |
| Access | `SHOBAI_BASIC_AUTH_USER`, `SHOBAI_BASIC_AUTH_PASSWORD`, `ALLOWED_ORIGINS` | Setting only one of the two auth values fails closed with `503`. |
| Headers | `ENABLE_HSTS`, `CSP_REPORT_URI` | Turn on HSTS only once the site is HTTPS-only. |

## API reference

Full schemas and error codes are in [API.md](API.md).

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/extract` | Text (JSON) or a file (multipart) in; a validated `ProcessedDocument` out. Optional `adapt` and `readingLevel` (`simple` / `very-simple`). |
| `GET` | `/api/ai` | Whether AI adaptation is available (no secrets). |
| `GET` / `POST` | `/api/speech` | Server speech availability, and synthesis of one section (≤ 4,000 characters) to `audio/mpeg`. |
| `GET` / `POST` | `/api/transcribe` | Transcription availability (`fallback: browser` or `none`), and transcription of a sniffed audio file (≤ 25 MB, ≤ 10 minutes). |
| `GET` / `POST` | `/api/describe-image` | Vision availability, and an AI description of one sniffed PNG/JPEG image (≤ 8 MB). Returns a strict summary/details/equations/labels/uncertainties object. |
| `POST` | `/api/feedback` | Feedback by kind: rating, suggestion, bug, feature or survey. Document text is never accepted. |
| `GET` | `/api/health` | Readiness probe. Bypasses Basic auth. |
| `GET` | `/api/admin/feedback` | Aggregated feedback summary. Requires Basic auth. |
| `POST` | `/api/admin/rate-limit` | Resets in-memory rate-limit buckets. Requires Basic auth. |

Every API response carries `cache-control: no-store`, `nosniff` and an `x-request-id`. Errors use a single shape, `{ ok: false, requestId, error: { code, message, nextStep } }`, and never include stack traces, prompts or provider response bodies.

## Browser support and permissions

Each browser feature is checked for support before use, and each has a working fallback:

| Capability | API | If unavailable |
|---|---|---|
| Record audio | `getUserMedia` + `MediaRecorder` (WebM/Opus, Ogg, or MP4/AAC on Safari) | The Record button is replaced by a note, and file upload still works. If the microphone is blocked or missing, a specific message explains how to fix it. |
| Copy | Async Clipboard API | Falls back to a hidden textarea and `execCommand("copy")`, and then to a message asking the user to select the text. |
| Share | Web Share API | The Share button is hidden. Copy and Download remain. |
| Keep screen on during audio | Screen Wake Lock | Playback continues; the device may lock. The lock is requested again when the tab returns. |
| Read aloud | Azure server speech or `speechSynthesis` | The transcript stays visible, and missing voices are reported. |
| On-device transcription | Whisper in a Web Worker (WebAssembly) | English only. Bangla is told to use server transcription or paste text. |
| Live captions | Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) | The page says the browser has no live recognition and offers recorded transcription. Bangla support depends on the browser; Chrome's `bn-BD` support varies. |
| Voice ledger read-back | `speechSynthesis` | The entry is still saved; a message says no Bangla voice is installed. |
| BdSL reference video | `youtube-nocookie.com` `<iframe>`, no autoplay | Offline, blocked, or failed embeds show the pictogram and keep the Ishaara.ai link. |
| Reviewed offline BdSL clip | HTML `<video>` + WebVTT captions | A failed local clip falls back to the YouTube embed, then the pictogram. |
| Motion | CSS animation | Off with `prefers-reduced-motion` or the **Reduce motion** preference. |

**Permissions-Policy:** `camera=()`, `microphone=(self)`, `geolocation=()`, `payment=()`, `usb=()`.
- The microphone is allowed for this site only, so recording works. The microphone is released the moment recording stops.
- Phone photos use the file picker's `capture` attribute, so camera access is never requested.

**CSP:**
- Scripts use a per-request nonce with `'strict-dynamic'`.
- `connect-src` is limited to this site, plus the Whisper model hosts when on-device transcription is enabled.
- `frame-src` is limited to this site and `https://www.youtube-nocookie.com` for the BdSL reference embeds.
- `object-src 'none'` and `frame-ancestors 'none'` are set.

## Privacy and security

| Data | Where it lives |
|---|---|
| Uploaded files, extracted text, generated audio, transcripts | Server memory, for the duration of the request only |
| Microphone recordings | The browser, until the user presses Transcribe |
| Preferences, custom cards, and the voice ledger | Browser `localStorage` only |
| AI adaptation input | Extracted section text only, and only after opt-in |
| AI image description input | One uploaded image only, and only after the user presses **Describe this image with AI** |
| BdSL reference embeds | Loaded directly from `youtube-nocookie.com` on `/signs`, only while the browser is online. No document text or audio is sent. The embed provider's terms and privacy policy apply; if the embed is blocked or the browser is offline, the card stays on the pictogram. |
| Rate-limit keys | A SHA-256 hash of the client key, kept in memory or in Upstash with a 10-minute lifetime |

**Main controls:**
- File types are checked from their content (magic bytes) and must match the extension and declared type.
- Request bodies are capped while they stream in.
- Filenames are sanitised.
- Cross-origin `POST` requests are rejected.
- Prompts treat documents as data. An attempt to smuggle in an extra `<section>` tag is neutralised.
- `npm run check-secrets` scans the repository and the build output for leaked keys.

The plain-language notice is at `/privacy`. Full detail is in [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md).

## Testing and quality

```bash
npm run lint          # ESLint
npm run typecheck     # next typegen + tsc --noEmit
npm test              # Vitest: 45 files, 280 tests (live deployment checks skip when no server is running)
npm run build         # production build
npm run check-secrets # credential scan
```

With a production server running (`npm run build && npm run start`):

```bash
npm run test:api      # live endpoint, header, origin, and malformed-input checks
npm run test:ui       # headless Chrome: keyboard, focus, 320 px reflow, 200% zoom,
                      # forced colours, reduced motion, touch targets, axe-core WCAG,
                      # and /signs media: no autoplay, safe external links, offline fallback
npm run eval:live     # opt-in live AI/speech evaluation (39 Bangla/English cases with automatic scoring)
```

Helpers:

```bash
node scripts/capture-screenshots.mjs   # regenerate the README screenshots (BASE_URL=…)
node scripts/generate-icons.mjs        # regenerate PNG app icons from assets/shobai-mark.png
npm run fixtures:generate              # rebuild the synthetic PDF and image fixtures
```

The full verification matrix is in [TESTING.md](TESTING.md) and [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md).

## Project structure

```text
assets/                 Brand source mark used to regenerate app icons
app/                    Routes (App Router)
  api/                  extract · ai · speech · transcribe · describe-image · feedback · health · admin
  reader/               Reader page and client (input, recording, paste, results)
  voice/ captions/ signs/ communication/ settings/ privacy/
  icon.png, apple-icon.png, layout.tsx, globals.css
components/
  reader/               Results, views, AudioReader, AudioRecorder, first-run guide
  voice/ captions/ signs/  Voice ledger, near-live captions, sign cards and media player
  feedback/             Feedback panel, dialog launcher, survey prompt
  settings/ communication/ privacy/
  ui/                   Logo, icons, notice, disclosure, toast, theme toggle
lib/
  ai/                   Prompts (versioned), OpenAI-compatible text and vision adapters, adaptation pipeline
  browser/              Clipboard, Web Share, Wake Lock, and paste helpers with fallbacks
  captions/             Web Speech capability detection and language tags
  processing/           Text, PDF, OCR, language, readability, speech chunking
  stt/ tts/             Groq and on-device Whisper, Azure Speech
  voice/                Deterministic command parser and local ledger
  signs/                Pictogram data, strict BdSL media gates, youtube-nocookie URL builder
  security/             Origin checks, Basic auth, upload sniffing, rate limiting
  validation/           zod schemas
  i18n/ export/ feedback/ config.ts errors.ts
public/                 manifest.json, icons/, bdsl/ (unreferenced AI demo placeholders)
scripts/                Smoke tests, live evaluation, icons, screenshots, fixtures
tests/                  unit/, integration/, fixtures/
docs/                   Screenshots and BdSL permission-request templates
docs/screenshots/       README images captured from the running app
proxy.ts                Per-request nonce CSP and optional Basic auth
next.config.ts          Static security headers and Permissions-Policy
render.yaml             Render Blueprint: one Node web service, health check, auto deploy
```

## Deployment

Shobai runs on any Node.js 20.9+ host, such as Vercel or a Node server behind a reverse proxy. It needs no database and no object storage.

```bash
npm ci && npm run build && npm run start
```

One deployment serves both the frontend and the `/api/*` routes, because the browser calls them on the same origin. **Do not split the UI and API across two hosts** unless you also rewrite those calls and configure CORS/cookies.

- **Render (recommended for OCR):** the repo includes `render.yaml`, so **New → Blueprint** can create one **Web Service** with build `npm ci --include=dev && npm run build`, start `npm run start`, health check `/api/health`, and Node `22.22.0`. The service URL (for example `https://shobai.onrender.com`) is the live demo. The Blueprint uses the free plan for a no-billing demo; switch to `1c-2g` (1 CPU / 2 GB) for reliable OCR. Free instances spin down when idle, so the first request may be slow.
- **Vercel:** one project is enough, but add Upstash (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) because serverless instances do not share in-memory rate limits. Confirm the OCR/canvas bundle fits the function size and duration limits.
- Keep provider keys in the platform's secret store.
- Configure Upstash for deployments with more than one instance.
- Make the proxy strip spoofed `X-Forwarded-For` and `X-Real-IP` headers, and allow request bodies of about 26 MB for audio uploads.
- Turn on `ENABLE_HSTS` only once the site is HTTPS-only.

The full checklist is in [DEPLOYMENT.md](DEPLOYMENT.md).

## BdSL media licensing and verification policy

The `/signs` board ships with 18 curated pictogram phrases. Each card combines three layers:

1. **Pictogram and text** — always available, including offline.
2. **Privacy-enhanced YouTube reference embed** — an official `youtube-nocookie.com` `<iframe>` with explicit start/end timestamps and never `autoplay=1`. The current build points at public BRAC, Grameenphone and Ahnaf Onnin videos with 0–15 second preview windows and a `Placeholder — Unverified Timestamps` reviewer label. These windows are placeholders, **not** phrase-level sign verification.
3. **External Ishaara.ai link** — `https://ishaara.ai/`, opened in a new tab with `rel="noopener noreferrer"`.

**No Deaf-reviewed local BdSL clip is referenced in this build.** `public/bdsl/` contains 18 AI-generated demo `.mp4` and `.vtt` files for testing the local player; every `bdslVideoUrl` is still `null`, so no local clip renders. Treat those files as unreviewed UI fixtures, **not** sign language.

- **Why existing datasets are excluded:**
  - **UNDP Ishara (`ishara.sonket.org`):** Authoritative e-dictionary, but UNDP terms forbid redistribution or derivatives without written permission.
  - **Ishaara.ai (BCC / ICT Division, EBLICT Project):** 4,050+ authentic BdSL signs, but strictly "All rights reserved"—Shobai links to it externally rather than downloading or bundling clips.
  - **Research datasets (`BdSLW401`, `BdSL60`, `SignBD`, `Exile404/Final_Dataset`):** Restricted to research-only/unclear licences or consist of pose landmarks/static images rather than redistributable video clips.
  - **`BdSL40`:** Adapted from Indian Sign Language (ISL), not authentic BdSL, and does not cover the 18 emergency phrases.
  - **Wikimedia Commons:** Contains no Bangla/BdSL sign clips.
- **No generative video AI:** Generative video models (Sora, Veo, Runway, Kling, etc.) must never be used for sign language because they hallucinate handshapes, palm orientation, movement paths, and facial grammar—creating dangerous inaccuracies for emergency phrases like *"I need a doctor"* and *"Emergency"*.
- **Strict 4-field local-clip gate:** `hasVerifiedBdslMedia()` in `lib/signs/data.ts` blocks any `<video>` element from rendering unless **all four** metadata fields are non-empty:
  1. `bdslVideoUrl` (e.g. `/bdsl/help.mp4`)
  2. `bdslLicense` (written permission or compatible open licence)
  3. `bdslReviewer` (fluent Deaf/BdSL signer verification)
  4. `bdslTranscript` (sign gloss / visual description)
- **YouTube embed gate:** `isVerifiedYoutubeEmbed()` requires a valid 11-character `youtubeVideoId`, integer timestamps with `0 <= youtubeStartSec < youtubeEndSec`, non-empty `bdslReviewer` and `bdslTranscript`, and an online browser. Downloading or bundling YouTube `.mp4` files violates YouTube's Terms of Service and is prohibited. A verified local `.mp4` always takes priority so offline communication works; otherwise the embed is shown, and offline or failed media falls back to the pictogram and the Ishaara.ai link.
- **Current YouTube windows are placeholders:** the 18 entries share a small set of channel videos with 0–15 second windows and a placeholder reviewer label. A fluent BdSL reviewer must log the exact phrase offsets and replace that label before the embeds can be treated as verified. Cards label them as online YouTube streams, not reviewed clips.
- **Permissible synthetic fallback (`IsharaKotha`):** If an avatar corpus is evaluated before human signer recordings are available, **IsharaKotha: Avatar-based Bangla Sign Language Corpus** (Shahjalal University of Science and Technology, April 2026, DOI `10.17632/6ykgx65ks5.2`) is licensed under **CC BY 4.0** and may be adapted with attribution **only if** a fluent BdSL signer verifies every emergency phrase before shipping.
- **AI-generated demo fixtures:** the `.mp4`/`.vtt` files in `public/bdsl/` are unreferenced UI fixtures. If one is ever wired up for a demo, set `isAiGenerated: true`; the card then shows a high-visibility English/Bangla "AI can make mistakes" warning and links to `ishaara.ai`. Never ship them as reviewed BdSL.
- **Replacing with Deaf-reviewed recordings:** drop a reviewed `.mp4` (plus optional poster image and `.vtt` captions) into `public/bdsl/<id>.mp4`, populate all four gating fields in `lib/signs/data.ts` with the real reviewer/licence/gloss, and set `isAiGenerated: false`. See [docs/bdsl-permission-request.md](docs/bdsl-permission-request.md) for the BCC/UNDP permission request templates.

## Known limitations

- **Unverified providers:** the AI text, AI vision, Azure Speech and Groq adapters are tested with mocks. Their live quality, cost and Bangla accuracy haven't been measured yet; [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md) is the plan for that.
- **OCR limits:** up to 10 pages per request and a 25-second deadline. Handwriting, complex tables and low-quality photos haven't been tested.
- **On-device transcription:** English only and experimental. Bangla needs Groq.
- **Captions:** near-live at best, browser-dependent, and not certified real-time. Chrome's Bangla recognition is inconsistent; the page says so and offers recorded transcription.
- **Voice ledger:** deterministic phrase parsing, not general natural-language understanding. Unusual word order or unseen number words may need correction in the confirm form.
- **Sign lookup:** pictograms plus privacy-enhanced YouTube reference embeds whose timestamp windows are still placeholders. No Deaf-reviewed local BdSL clip is referenced, and nothing here is a sign-language translation.
- **BdSL media depends on the network:** embeds require YouTube to be reachable; offline or blocked media falls back to the pictogram. The local player is ready but has no reviewed clip yet.
- **Not supported:** video input, full-sentence sign-language recognition/translation, and reviewed BdSL media.
- **Browser features vary:** browser voices, Web Speech recognition, Web Share and Wake Lock differ by browser and device. Every one has a fallback.
- **Styles CSP:** `style-src` still allows `'unsafe-inline'` for compatibility with Next.js.
- **Manual testing:** automated axe and emulation checks pass, but no manual screen-reader or real-device audit has been recorded yet.

## Documentation

| Document | Covers |
|---|---|
| [API.md](API.md) | Endpoint contracts, limits, error codes |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Boundaries, Content IR, data flows |
| [AI_SPEC.md](AI_SPEC.md) | AI pipeline, prompt rules, validation and fallbacks |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Tokens, components, interaction patterns |
| [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md) | Threat model and privacy baseline |
| [TESTING.md](TESTING.md) / [ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md) | Test strategy and accessibility evidence |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Runtime, environment and release checklist |
| [PRD.md](PRD.md) / [PLAN.md](PLAN.md) | Requirements and progress |
| [PROVIDER_REVIEW.md](PROVIDER_REVIEW.md) / [PROVIDER_EVALUATION.md](PROVIDER_EVALUATION.md) | Provider options and the evaluation protocol |
| [docs/bdsl-permission-request.md](docs/bdsl-permission-request.md) | Email templates for BCC/UNDP BdSL media permission |
| [AGENT.md](AGENT.md) / [SKILL.md](SKILL.md) | Contributor and coding-agent rules |

## Contributing

Read [AGENT.md](AGENT.md) first. Keep changes focused. Preserve the separation between source and AI output. Translate every new UI string in `lib/i18n/messages.ts` (a test fails otherwise). Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run check-secrets` before opening a pull request.

## License

MIT. See [LICENSE](LICENSE).

> Shobai is an accessibility tool, not a medical device, diagnostic tool, legal service, or accessibility certification. Always check critical information, such as medical, legal, financial or official instructions, against the original source.
