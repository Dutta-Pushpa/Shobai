# Demo Script — Shobai

**Target duration:** 3–4 minutes for the current build. **Use only features that
work in the build being recorded.** This repository implements source extraction,
including scanned-PDF OCR, optional AI text adaptation, Reading/Cards, and
Audio-first with optional Azure server speech or browser fallback. AI adaptation
requires a server-side provider and an explicit checkbox opt-in; server speech
requires `TTS_*` configuration. Without them, the app uses source-preserving/
source-derived views and browser speech. AI image descriptions are not
implemented, and no live AI or speech provider has been quality-validated. Do not
record a simulated feature as live. Mark prerecorded or mocked output clearly.

## Current build status

| Capability | Status | Demo it? |
|---|---|---|
| Pasted text extraction | Working | Yes |
| Text-layer PDF extraction with page references | Working | Yes |
| Scanned-PDF OCR (up to 10 pages) | Working, labelled partial | Yes, with caveat |
| PNG/JPEG OCR (English/Bangla) | Working, labelled partial | Yes, with caveat |
| Empty-page / unreadable-scan warnings | Working | Yes |
| Unsupported, corrupt, encrypted, oversized errors | Working | Yes, briefly |
| Keyboard focus, mobile reflow, preferences | Working (automated smoke test) | Yes |
| Reading view | AI-generated when configured/opted in; otherwise source-preserving | Yes, with caveat |
| Cards view | AI-generated key points/definitions when available; otherwise source-derived | Yes, with caveat |
| Audio-first | Optional Azure server speech + transcript, or browser fallback; no autoplay | Yes, only with a configured server voice or installed browser voice |
| AI text adaptation | Implemented; requires provider + opt-in; not live-quality-validated | Only if configured and terms reviewed |
| AI image descriptions | Not implemented | No |
| Validated server-side Bangla speech | Adapter implemented; no live voice/quality validation | Only as unvalidated if configured, with the limitation stated |

## Preparation

- [ ] Verify the production build and a clean-browser flow.
- [ ] Use a public or permissioned sample, never a real sensitive document.
- [ ] Rehearse with the actual supported file and language.
- [ ] Confirm whether the demo server has an AI provider configured. If not, leave
      the “Generate AI adaptations” checkbox off and show the source-only labels.
      If it is configured, review provider terms first and say the output is
      model-generated and unverified.
- [ ] Confirm the source views are labelled correctly and that AI image
      descriptions remain absent before promising them.
- [ ] Confirm whether the demo server has a speech provider configured. If not,
      check whether the demo browser has a Bangla or English speech voice before
      showing audio playback; otherwise show the transcript and no-voice message.
      If it is configured, state that voice quality is not yet reviewed.
- [ ] Prepare a backup recording and disclose any simulated section.
- [ ] Keep the demo under the rate limit (30 requests per 10 minutes).

## Storyboard and narration

**0:00–0:25 — The barrier**
“Digital information often arrives in a single format: dense text, unexplained
diagrams, or speech without accessible alternatives. People have different ways
they prefer to access the same information.”

**0:25–0:45 — Introduce Shobai**
“Shobai is designed to adapt supported content to a person’s preferences. It
keeps the source visible and separates that source from generated explanations.
This build focuses on the first half: safe, traceable extraction.”

**0:45–1:35 — Provide and process content**
Paste a short Bangla or English sample and extract it. Show the detected heading,
source reference, and warning area. Then upload a text-layer PDF and show
`Page 1` / `Page 2` references. Optionally upload a clean image and say:
“This text came from machine OCR and is marked partial; it may contain errors.”
State the limits: 10 MB, 50 PDF pages, 60,000 characters.

**1:35–2:10 — Show extraction and a limit honestly**
Upload the scanned-PDF fixture and show that page 1 is OCR'd with a `Page 1`
reference and an OCR warning. Say: “Scanned pages are rendered and OCR'd up to 10
pages; this is machine text and may contain errors.” Then upload the blank-scan
fixture or an unsupported file and show the actionable next step. Say: “When OCR
finds nothing, we show the limit instead of inventing text.”

**2:10–2:45 — Content views**
If no AI provider is configured, leave AI adaptation off. Switch to Reading, then
Cards, then Audio-first. Say: “Reading keeps the source wording and surfaces
extracted key sentences. Cards reorganize the same source. Neither is an AI
summary in this configuration.” If a reviewed provider is configured, check
“Generate AI adaptations” once, wait for the status, and point out the separate
“AI-generated” labels and the source below. Do not claim the output is verified.
On Audio-first, show the transcript. If a server voice is configured, play one
section and stop it; if not, use a browser voice when installed, otherwise show
the no-voice message. Say: “Playback never starts automatically. This uses the
configured server voice or a voice installed on this device; the Bangla voice
quality has not been validated.”

**2:45–3:05 — Preferences and access**
Open Preferences, enable larger text and high contrast, then reload to show
persistence. On the reader, use Tab to reach the skip link, the form, and the
submit button. Mention the 375 px mobile, 200% text-size, forced-colors, and
reduced-motion smoke checks. Do not claim a screen-reader or WCAG audit.

**3:05–3:20 — What is missing**
“Optional AI text adaptation and server speech are implemented behind
server-side providers and explicit user actions, but we have not validated a live
model’s quality or a Bangla voice. AI image descriptions are still missing. No
control pretends they work.”

**3:20–3:35 — Close**
“Shobai makes digital information adapt to people—not the other way around. We
built the safe extraction flow and honest source views first, and we are clear
about what remains unverified.”

## Honesty checklist

- [ ] Identify current implemented features accurately.
- [ ] Label mocked/prerecorded content on-screen and in narration.
- [ ] Disclose incomplete features, tested formats, language limitations, and
      uncertainty.
- [ ] State that scanned PDF OCR is capped at 10 pages and OCR was tested on
      synthetic images plus one public-domain real English scan, not Bangla real
      scans or handwriting.
- [ ] Avoid universal accuracy, impact, or WCAG-conformance claims.
- [ ] If AI adaptation is shown, say it is model-generated, opt-in, and not
      live-quality-validated; keep the source visible.
- [ ] If server speech is shown, say it is provider-generated, user-initiated, and
      not voice-quality-validated; keep the transcript visible.
- [ ] Include live URL, repository, and AI-tool disclosures only after
      verification.
