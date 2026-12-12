# Product Requirements — Shobai (সবাই)

**Status:** Draft baseline for MVP planning. Requirements need validation with intended users. The currently implemented subset is tracked in [README.md](README.md#current-status).

## 1. Product definition

Shobai is an adaptive accessibility web application that transforms supported digital content into alternative presentations according to user-selected access preferences. Its competition MVP aims to help people read, hear, and learn from educational and everyday information through one shared processing workflow.

**Product principle:** Information adapts to the person—not the person to the information.

## 2. Problem and intended users

Digital information is often dense, visual-only, language-inaccessible, or speech-only. This can create barriers for blind and low-vision people, Deaf and hard-of-hearing people, people who prefer plain language or audio, Bangla-first users, and learners who benefit from structured presentation. These are access preferences, not mutually exclusive user categories.

The proposal identifies user needs; it does not constitute representative user research. Validate workflows with people with varied access needs before making impact claims.

## 3. Goals

1. Allow a guest, where feasible, to provide supported text, images, or PDFs and get a useful result.
2. Preserve source-derived content separately from generated adaptations.
3. Let users switch the same processed content among three genuinely different modes: Simplified Reading, Audio-first, and Visual Learning Cards.
4. Make language, visual, keyboard, and assistive-technology preferences configurable.
5. Surface processing status, generated content, limitations, and uncertainty.
6. Make the core flow responsive and operable with keyboard and screen reader.

## 4. MVP requirements (P0)

- Landing and reader experience with clear input instructions, loading, empty, success, partial-result, and error states.
- Pasted text and a declared, tested subset of PDF/image formats. Reject unsupported, oversized, corrupt, encrypted, or empty files safely.
- Extraction with page/section references where available, and a way to inspect extracted source text.
- A shared validated content representation feeding every output mode.
- Plain-language explanations in Bangla, with English optional if verified; preserve names, numbers, units, warnings, and formulas.
- Image/diagram descriptions for supported input, marked as AI-generated, with uncertainty instead of guessing.
- Adaptive Switch displays three distinct content structures without requiring re-upload or reprocessing.
- Audio-first view has transcript and usable play/pause/resume/stop controls if a Bangla voice provider passes quality testing. Otherwise state the limitation and do not present nonfunctional controls.
- Quality report states what was extracted, generated, omitted, or uncertain. It is not a certification.
- Semantic structure, visible focus, labels, keyboard navigation, announced statuses/errors, text resizing, reduced-motion support, and sufficient contrast are part of acceptance.
- Privacy notice, retention/deletion behavior, upload bounds, and server-side secret handling before public file processing.

**Current implementation note (11 Dec 2026):** The implemented build accepts
pasted text, PDF, PNG/JPEG image, and audio-file input. AI adaptation, AI image
description, server speech, and server transcription (Groq) are optional,
provider-gated adapters. Audio transcription produces an editable transcript with
TXT/SRT/VTT export; the on-device fallback is English-only because Bangla failed
the Dec 2026 spike. An uploaded image can be described by a configured vision
model; the result is labelled AI-generated and appended to the document IR
without replacing source text. Near-live captions use the browser's Web Speech
API where available, with a recorded transcription fallback. The voice ledger
parses sale/purchase commands deterministically and stores them in this browser.
The sign page is a curated pictogram lookup, explicitly not BdSL and not a
translation tool. Video input, certified real-time captions, reviewed BdSL media,
general voice navigation, and sign-language translation are not implemented. The
Audio-first view is an output mode for extracted text, not a converter for
speech-only content. See [README.md](README.md#known-limitations).

## 5. Follow-on and excluded scope

**Conditional P1:** Communication cards were selected and implemented as a
local-only quick-phrase aid after P0 stabilized; see [PLAN.md](PLAN.md). Audio-file
transcription (editable transcript) and downloadable outputs are now implemented.
A deterministic Bangla/English voice ledger (sale, purchase, stock and price
commands with confirm-before-save) is implemented for local use. Near-live
captions are implemented behind browser capability checks, not as a guaranteed
real-time service. A curated pictogram lookup is implemented, but vetted BdSL
resource references and reviewed sign clips remain unimplemented. General
voice-navigation commands and history remain unimplemented.
Do not present them as working.

**Out of MVP / future:** automatic real-time BdSL translation or recognition, broad website repair, offline AI, complex personalization, unrestricted voice-controlled external actions, and multi-user collaboration. A transcript is not a sign-language translation.

## 6. User journeys

1. **Text:** enter or paste content → choose language/access preferences → process → inspect source and adapted result → switch modes → review quality notes.
2. **Document:** choose supported file → see limits/privacy before upload → validate and process → receive page-aware extracted content and warnings → view adaptations.
3. **Audio preference:** open Audio-first for existing processed content → follow transcript/section indicator → control playback manually; never autoplay.

## 7. Acceptance criteria

A release candidate is not complete until a supported test input flows end-to-end; source and generated text are distinguishable; all three modes change information presentation; failure/uncertainty is visible; keyboard-only core navigation works; mobile layout works; no primary control is decorative; server secrets are not exposed; and a clean-browser test passes. Feature-specific cases and test records belong in [TESTING.md](TESTING.md).

## 8. Measures

Measure supported-file processing success, manually spot-checked extraction quality, time to first usable result, mode availability, keyboard blockers, screen-reader issues, user-rated clarity/usefulness, and warning recall. Record test-set composition, methods, sample sizes, and observed results. Do not invent targets or results before baselining.

## 9. Non-functional requirements

Privacy by default; bounded uploads and processing; graceful provider failure; mobile and desktop usability; validated structured outputs; traceable source references; accessible controls; and replaceable AI/speech providers. Exact size, retention, latency, and cost limits must be decided and documented before release.
