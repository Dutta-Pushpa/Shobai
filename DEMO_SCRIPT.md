# Demo Script — Shobai

**Target duration:** 3–4 minutes for the current build. **Use only features that
work in the build being recorded.** This repository implements source extraction,
including scanned-PDF OCR, optional AI text adaptation, Reading/Cards, and
Audio-first with optional Azure server speech or browser fallback. AI adaptation
requires a server-side provider and an explicit checkbox opt-in; server speech
requires `TTS_*` configuration. Without them, the app uses source-preserving/
source-derived views and browser speech. Post-submission additions include an
opt-in AI image description for PNG/JPEG uploads, a deterministic local voice
ledger, near-live browser captions with a recorded fallback, and a curated
pictogram lookup. A local communication-card board, a privacy notice, origin
checks, and optional deployment access controls are also implemented. Reviewed
BdSL media and sign-language translation are not implemented; the sign page is a
pictogram lookup. No live AI, vision, or speech provider has been
quality-validated, and no public deployment has been verified. Do not record a
simulated feature as live. Mark prerecorded or mocked output clearly.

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
| Communication cards | Local preset/custom phrases; browser read-aloud only; no server send | Yes, with the non-AAC caveat |
| Privacy notice | Plain-language `/privacy` page; not a legal review | Yes, briefly |
| Reading view | AI-generated when configured/opted in; otherwise source-preserving | Yes, with caveat |
| Cards view | AI-generated key points/definitions when available; otherwise source-derived | Yes, with caveat |
| Audio-first | Optional Azure server speech + transcript, or browser fallback; no autoplay | Yes, only with a configured server voice or installed browser voice |
| AI text adaptation | Implemented; requires provider + opt-in; not live-quality-validated | Only if configured and terms reviewed |
| AI image descriptions | Implemented; needs `AI_VISION_MODEL` and an explicit button press; not live-quality-validated | Only if configured; otherwise show the "not configured" note |
| Speech-to-text | Implemented: Groq after consent, or experimental on-device English | Yes, with the consent and accuracy caveat |
| Near-live captions | Browser Web Speech where supported; recorded fallback | Only if the demo browser supports it; label "near-live" |
| Voice ledger | Deterministic local parser + browser read-back; stored locally | Yes, with a prepared Bangla or English phrase |
| Pictogram lookup | Curated pictogram phrases; search, categories, read-aloud | Yes, with the "not sign language" caveat |
| Reviewed BdSL media / sign translation | Not implemented | No |
| Validated server-side Bangla speech | Adapter implemented; no live voice/quality validation | Only as unvalidated if configured, with the limitation stated |

## Preparation

- [ ] Verify the production build and a clean-browser flow.
- [ ] Use a public or permissioned sample, never a real sensitive document.
- [ ] Rehearse with the actual supported file and language.
- [ ] Confirm whether the demo server has an AI provider configured. If not, leave
      the “Generate AI adaptations” checkbox off and show the source-only labels.
      If it is configured, review provider terms first and say the output is
      model-generated and unverified.
- [ ] Confirm the source views are labelled correctly. If a vision model is
      configured, describe one diagram and show the AI-generated label and
      uncertainties; if not, show the "not configured" note instead of promising it.
- [ ] Confirm whether the demo server has a speech provider configured. If not,
      check whether the demo browser has a Bangla or English speech voice before
      showing audio playback; otherwise show the transcript and no-voice message.
      If it is configured, state that voice quality is not yet reviewed.
- [ ] Check whether the demo browser supports live captions. Chrome may not
      support `bn-BD`; if not, use the recorded-transcription fallback and say so.
- [ ] Prepare a short ledger phrase, for example “দুই কেজি চাল একশো বিশ টাকা
      বিক্রি করলাম”, and decide whether to demonstrate the microphone or type it.
- [ ] Prepare a backup recording and disclose any simulated section.
- [ ] Rehearse the communication-card add/delete flow and confirm whether the
      demo browser has a Bangla voice. If it does not, show the card and the
      missing-voice message instead of pretending audio works.
- [ ] Keep the demo under the extraction rate limit (30 requests per 10 minutes); server speech has a separate 120-request bucket.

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

**3:05–3:25 — Communication cards**
Open Communication. Show one Bangla and one English card, add a custom card, and
reload to show that it stays in this browser. Delete it with the confirmation step.
Say: “Cards are stored locally, never sent to the server, and never autoplay. They
are not a medical device, a complete AAC system, speech-to-text, or sign-language
translation. Read-aloud uses a browser voice if one is installed.” Stop the demo
rather than claiming a Bangla voice review.

**3:25–3:40 — What is missing**
“Optional AI text adaptation, image description, server speech and transcription
are implemented behind server-side providers and explicit user actions, but we
have not validated a live model’s quality or a Bangla voice. Captions are near-live
where the browser supports them, not certified real-time. The voice ledger is a
deterministic local notebook, not accounting software or general voice navigation.
The sign page is a pictogram lookup, not Bangla Sign Language, and reviewed BdSL
clips and sign-language translation are still missing. The privacy notice and
security controls are implemented, but this is not a public deployment or a WCAG
certification. No control pretends otherwise.”

**3:40–3:55 — Close**
“Shobai makes digital information adapt to people—not the other way around. We
built the safe extraction flow, honest source views, local communication and voice
tools, and a pictogram lookup, and we are clear about what remains unverified.”

If time allows, show one optional access module after the core flow: type a ledger
phrase, correct a field, save it, and mention that entries stay in this browser; or
search a pictogram and read it aloud while repeating that it is not BdSL. Do not
trade the core extraction story for extra modules.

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
- [ ] If AI image description is shown, say it is model-generated, opt-in, and not
      live-quality-validated; keep the source and the AI-generated label visible.
- [ ] If captions are shown, say they are near-live, browser-dependent, and not
      certified real-time or a sign-language translation.
- [ ] If the voice ledger is shown, say it is a local notebook with deterministic
      parsing, not accounting software, and that entries stay in the browser.
- [ ] If the sign lookup is shown, say it is a pictogram phrase board, not Bangla
      Sign Language, and that no reviewed sign clips are bundled.
- [ ] If communication cards are shown, say they are local-only quick phrases, not
      a medical device/AAC system, and that no Bangla browser voice was validated.
- [ ] Include live URL, repository, and AI-tool disclosures only after
      verification.
