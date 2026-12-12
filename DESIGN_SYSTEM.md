# Design System — Shobai

**Purpose:** A practical, evolving UI baseline for an accessible information-adaptation tool. It is not an accessibility certification.

## Experience principles

1. **Choice without labels:** offer combinable access preferences; do not require users to disclose or select a disability.
2. **Source and adaptation are distinct:** label extracted source, AI-generated explanation, and machine-generated description consistently.
3. **Calm and predictable:** use clear hierarchy, short instructions, stable navigation, and explicit progress/error states.
4. **Accessible by default:** semantic HTML and keyboard operation are foundational, not optional polish.
5. **No surprise:** no autoplay, unexplained mode changes, colour-only status, or hidden processing.

## Visual tokens

Use a quiet, high-contrast neutral canvas with a deep indigo/blue primary and a restrained teal accent. Avoid relying on color to convey state. Proposed starting tokens (validate contrast for each foreground/background pairing):

```css
:root {
  --color-ink: #172033;
  --color-muted: #4b5565;
  --color-surface: #ffffff;
  --color-canvas: #f6f8fb;
  --color-primary: #2447a8;
  --color-primary-hover: #19377f;
  --color-accent: #087e78;
  --color-border: #c9d1dc;
  --color-error: #a12622;
  --color-success: #24633f;
  --radius-control: 0.65rem;
  --radius-card: 1rem;
  --space-unit: 0.25rem;
  --focus-ring: 0 0 0 3px #f0b429;
}
```

Typography must support Bangla and Latin scripts. Use a readable system sans-serif stack with explicit Bengali-capable fallbacks. Keep body copy comfortably sized, allow user text scaling without clipping, and use short line lengths for reading content. Confirm the chosen font licensing before bundling a font.

### Theming

The interface is built on semantic CSS custom properties (`--color-ink`, `--color-surface`, `--color-border`, and so on). Light and dark values swap those tokens; components must use the tokens instead of literal colors so both themes stay consistent. Users can choose **System**, **Light**, or **Dark** in `/settings` or use the header shortcut. System mode follows `prefers-color-scheme`, the explicit High contrast preference overrides the color theme, and the saved theme is applied before first paint. Verify new surfaces for contrast in both themes and under forced colors.

## Layout and components

- Use semantic landmarks (`header`, `nav`, `main`, `footer`) and one clear page-level heading.
- Keep primary task actions prominent and labelled with verbs; provide text labels alongside icons.
- Use large, comfortably spaced targets, particularly for play/pause and mode switching.
- Group related preferences with `fieldset`/`legend`; state that options are optional and combinable.
- Use cards for one concept per learning card, with sequence and navigation announced to assistive technology.
- Keep extracted content and generated adaptation in clearly headed panels; do not use color alone to distinguish them.
- Provide text alternatives for meaningful visuals. Decorative images use empty alt text.

## Adaptive Switch

Use three explicitly named modes: **Simplified Reading**, **Audio-first**, and **Visual Learning Cards**. Implement as accessible tabs or a labelled radio group, following the selected pattern's keyboard behavior. Announce changed mode and preserve logical focus. Mode changes must change content organization, not just color or font. If audio is not available, show a truthful unavailable state and keep transcript accessible.

Audio-first should keep the transcript visible next to the controls. Server speech
and browser speech must be labelled distinctly; do not imply that a configured
server voice has been quality-validated. The active source section is highlighted,
but sentence-level audio synchronization is not implemented. Never autoplay.

The current build uses the shorter labels **Reading** and **Cards** and labels
generated blocks separately. When no adapted fields are present, panels say they
are source-preserving/source-derived; when AI adaptation is enabled and succeeds,
generated text, key points, definitions, and adaptation status are explicitly
marked. Do not rename the modes to imply AI output when the source-only fallback is
showing.

## Interaction states

Every asynchronous action must have visible progress and a programmatic status announcement. Errors must explain the cause where safe and give a next step. Partial success must identify missing/uncertain portions. Confirm before destructive deletion. Do not autoplay audio. Respect `prefers-reduced-motion`; avoid motion that is required to understand state.

## Motion

- Motion uses only `opacity` and `transform`, with the tokens `--duration-fast` (140 ms), `--duration-base` (240 ms), `--duration-slow` (480 ms) and `--ease-out`.
- Every animation lives inside `@media (prefers-reduced-motion: no-preference)` and is also switched off by the **Reduce motion** preference (`html[data-motion="reduced"]`).
- Motion is never the only signal of state: loading also has text and a live region, and selection also has colour and `aria-*`.
- Used for:
  - a one-time rise-in of page content, in reading order;
  - fades for result panels, tabs, menus and disclosures;
  - toast and dialog entrances;
  - an indeterminate progress line while loading;
  - a pulsing dot while recording;
  - button hover lift and press.
- Decoration (the hero glow) is hidden under high contrast, reduced clutter and forced colours.

## Brand

The brand mark lives in `assets/shobai-mark.png`; the header and footer render `public/brand/shobai-mark-128.png` through `components/ui/logo.tsx`, and the homepage uses the full lockup at `public/brand/shobai-logo.jpeg`. PNG and maskable icons for installation are generated with `node scripts/generate-icons.mjs`; keep the generated favicon and app icons in step whenever the mark changes.

## Accessibility target and verification

Use WCAG 2.2 AA as a design target, not a claim of conformance. Test text and non-text contrast, zoom/text resizing, visible focus, focus order, keyboard-only completion, labels/instructions/errors, status announcements, screen-reader reading order, mobile reflow, and reduced motion. Test actual flows with assistive technology; automated scans alone are insufficient. Refer to [TESTING.md](TESTING.md).
