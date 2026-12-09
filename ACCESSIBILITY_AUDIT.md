# Accessibility Audit — Shobai

**Status (9 Dec 2026):** Automated keyboard/reflow/axe checks pass for the reader,
communication cards, privacy notice, settings, and home. No manual screen-reader,
physical-device, or formal WCAG audit has been completed. This document records
evidence and the remaining manual checks; it is not a certification.

## Scope checked automatically

- Desktop Chromium at 1280 × 900.
- Reader input, extracted source, Reading, Cards, Audio-first, mocked AI result,
  mocked server-speech result, settings, home, communication cards, and the
  privacy notice.
- Keyboard skip link, focus transfer, keyboard submission, error focus, tab
  arrow-key navigation, and visible focus outline.
- Unique document titles on `/reader` and `/settings`, plus the AI-availability
  status shown before the reader opt-in.
- 200% text size, WCAG text-spacing override, 320 CSS-pixel reflow, forced-colors
  emulation, reduced-motion emulation, and 44 px mobile controls.
- axe-core WCAG 2.0/2.1 A/AA scans on the tested states.
- Browser console and uncaught-exception checks.

## Recorded automated result

Run on 9 Dec 2026 against a production build (`npm run build` then `npm run start`):

| Check | Result |
|---|---|
| `npm run test:ui` | 74 checks passed |
| axe serious/critical violations | None found on tested states |
| Horizontal overflow at 200% text | None found |
| Horizontal overflow at 320 CSS px | None found |
| Horizontal overflow with WCAG text spacing | None found |
| Forced-colors content visibility | Passed |
| Reduced-motion transition/animation reduction | Passed |
| Mobile 44 px target check | Passed |
| Console errors/uncaught exceptions | None found |

Screenshots are written to `tests/artifacts/` by the smoke test. They are local
artifacts, not committed evidence.

## What the automated checks do not establish

- They do not emulate a real screen reader, speech output, braille display, or
  user's actual browser/AT combination.
- They do not prove that a screen-reader user can understand the source,
  generated text, error recovery, or transcript in context.
- They do not replace manual zoom, text-spacing, forced-colors, or touch testing
  on a physical device.
- They do not establish WCAG conformance or legal compliance.
- The server-speech view used a mocked provider status. No live Bangla voice was
  heard or reviewed.

## Manual audit script — screen reader

Run this with at least one real screen reader and record the exact browser,
operating system, screen reader, and version. Do not mark it passed from an
automated accessibility-tree check.

### NVDA + Chrome on Windows

1. Start NVDA and open `/reader`.
2. Navigate by landmarks: confirm one main landmark, a labelled navigation, and
   the skip link works.
3. Navigate the form by headings, labels, and form fields. Confirm the language
   choices, title field, file upload control, AI opt-in, and submit button have
   understandable names and states. Confirm the AI-availability message is read
   before the opt-in and that the checkbox is disabled when the deployment has no
   provider configured.
4. Submit empty content. Confirm the alert is announced and focus moves to it.
5. Submit a short English passage and a short Bangla passage. Confirm the result
   heading is announced and source text/references are distinguishable.
6. Move through Source, Reading, Cards, and Audio-first tabs with arrow keys.
   Confirm the selected tab and panel relationship are announced.
7. In Reading and Cards, confirm generated content is labelled separately from
   source content and uncertainty notes are announced.
8. In Audio-first, confirm the transcript is readable, controls have names and
   states, playback is not automatic, and a failed/absent provider leaves the
   transcript usable.
9. Open `/communication`. Move through the language filters with Enter/Space,
   confirm pressed states are announced, add and delete a custom card, and confirm
   the status messages are understandable. Confirm speech never starts
   automatically and that the missing-voice message is clear.
10. Open `/privacy`; navigate its headings and lists and confirm the provider and
    storage sections are understandable in order.
11. Open `/settings`, change preferences, reload, and confirm persisted values
    are announced correctly. Reset preferences.
12. Record any confusing announcement, lost focus, trap, or unlabeled control as
    a blocker with a screenshot and steps.

### VoiceOver + Safari on macOS/iOS

Repeat the same journey using the rotor for landmarks, headings, forms, and
tables/lists. On iOS, check touch exploration, the tabs, audio controls, and
mobile reflow. Record the device and OS version.

## Manual audit script — visual and input

1. Zoom the browser to 200% and 400%; check reflow, clipping, overlapping text,
   sticky elements, and horizontal scrolling at 320 CSS px.
2. Apply the user's increased-text and increased-spacing preferences; confirm
   they do not hide controls or break reading order.
3. Emulate or use Windows high contrast/forced colors; confirm borders, focus,
   errors, warnings, selected tabs, and audio states remain distinguishable.
4. Enable reduced motion; confirm transitions/animations are not required to
   understand state changes.
5. Use keyboard only from first load through extraction, all four views, audio
   controls, communication-card add/delete/filter, privacy navigation, settings,
   and reset. Confirm no focus trap and no inaccessible custom control.
6. Test at least one physical phone with touch and a real installed browser voice,
   if audio or communication-card read-aloud is being demonstrated. Do not claim
   a validated Bangla voice from browser speech availability alone.
7. On a physical phone, confirm the communication grid remains usable at 320 CSS
   px and that card action buttons are large enough to tap.

## Current findings

- Automated checks found no serious/critical axe violations, no horizontal
  overflow in the tested states, and no console errors.
- The reader now states AI availability before opt-in, and `/reader` and
  `/settings` have unique page titles.
- The current build accepts text, PDF, and image input only. It does not provide
  audio/video transcription, captions, or sign-language translation, so it does
  not yet serve Deaf or hard-of-hearing users who need speech-only content
  converted to text. The Audio-first view is an output mode for extracted text.
- No critical automated blocker has been identified.
- Manual screen-reader, physical-device, live-voice, and formal conformance
  checks remain open. The absence of an automated finding is not evidence that
  those workflows pass.

## Sign-off

| Date | Reviewer | AT/device | Scope | Result | Blockers |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

A release must not state “WCAG compliant”, “screen-reader tested”, or “accessible
for everyone” until the relevant manual evidence exists and is recorded here.
