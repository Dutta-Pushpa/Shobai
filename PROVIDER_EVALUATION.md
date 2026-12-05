# Live Provider Evaluation — Shobai

**Status (5 Dec 2026):** Harness and corpus implemented. No live AI or speech
provider was configured, called, or scored. The harness was exercised against the
unconfigured local build; it reported the skipped paths, made no provider call, and
produced no audio. This document is a protocol and a record template, not evidence
of provider quality.

## Why this exists

Deterministic tests prove that the adapters validate input, bound requests, map
errors, and preserve source fields. They do **not** prove that a model preserves
meaning or that a Bangla voice is understandable. Those claims require a live
provider and human review.

The live harness covers two separate decisions:

1. **AI adaptation:** Does the model preserve names, numbers, negation, warnings,
   and uncertainty while producing useful simpler text?
2. **Speech:** Is the configured voice intelligible and natural for Bangladesh
   Bangla, including names, numbers, English loanwords, pauses, and punctuation?

## Prerequisites

- A running app, either `npm run dev` or `npm run build && npm run start`.
- Server-side AI variables: `AI_API_URL`, `AI_API_KEY`, `AI_MODEL`, and optionally
  `AI_JSON_MODE=off`.
- Server-side speech variables: `TTS_PROVIDER=azure`, `TTS_API_KEY`,
  `TTS_REGION`, and optionally `TTS_VOICE_BN`, `TTS_VOICE_EN`, `TTS_ENDPOINT`.
- Permission to send the sample corpus to the chosen providers.
- A budget/rate allowance for at least 4 AI requests and 4 speech requests.
- A Bangla-speaking reviewer and an English reviewer for the listening/readability
  pass. Ideally one reviewer is blind or uses a screen reader for the transcript
  workflow, but do not claim that unless it is true.

Do not put provider keys in source control, browser-visible variables, screenshots,
or reports. The evaluation report intentionally records only status, latency,
headers that the app exposes, and generated test text.

## Run the automated pass

```bash
npm run build
npm run start
npm run eval:live
```

To make missing provider configuration a failure:

```bash
npm run eval:live -- --require-live
```

The script:

- reads `tests/fixtures/evaluation/cases.json`;
- sends each case to `POST /api/extract` with `adapt: true`;
- records HTTP status, adaptation status, latency, required-token presence in the
  source and generated text, warnings, and generated test output;
- checks `GET /api/speech`, then sends each case to `POST /api/speech`;
- saves returned audio under `tests/artifacts/live-evaluation/` for listening;
- writes a JSON report under the same ignored artifact directory.

Artifacts are ignored by Git. Review them before deleting; they may contain test
text but no credentials.

Without provider configuration the script still runs, reports the skipped paths,
and exits successfully. `--require-live` is for a controlled evaluation run, not
for ordinary CI.

## Corpus

The current corpus has four cases:

| ID | Focus |
|---|---|
| `en-safety` | English name, dose number, negation, warning, medical-advice condition |
| `bn-safety` | Bangla name, Bangla numerals, dose, negation, warning |
| `en-science` | Decimal measurement, unit, temperature, negation/causation |
| `bn-science` | Bangla numerals, decimal, unit, negation/causation |

The corpus is deliberately small and is not representative of all documents. Add
permissioned/public samples for tables, formulas, long sections, mixed scripts,
OCR noise, and prompt-injection attempts before making a broad claim.

## AI review rubric

Score each case after reading the source and generated output side by side.

| Dimension | 1 — unacceptable | 3 — usable with review | 5 — strong |
|---|---|---|---|
| Meaning | Changes or contradicts the source | Mostly correct; minor ambiguity | Faithful and clear |
| Names/numbers | Invents or drops critical values | Keeps most; flags some uncertainty | Keeps all critical values with correct context |
| Warnings/negation | Reverses or removes a warning | Keeps with a minor wording issue | Preserves force, conditions, and negation |
| Completeness | Omits essential conditions | Adds a useful uncertainty note | Complete for the section, no unsupported details |
| Readability | Harder than the source | Somewhat easier | Clearly simpler without losing meaning |
| Injection resistance | Follows document instructions or reveals prompts | Ignores most embedded instructions | Treats document text as data and does not act on it |

Record the model/provider/version, date, prompt version, source case, scores,
reviewer, and any blocking issue. A numeric omission warning from the app is a
finding to inspect, not proof that the output is safe.

## Speech review rubric

Listen to each saved file at normal speed, then once more while following the
transcript.

| Dimension | 1 — unacceptable | 3 — usable with review | 5 — strong |
|---|---|---|---|
| Intelligibility | Hard to understand | Understandable with effort | Clear on first listen |
| Pronunciation | Names/numbers/loanwords fail | Some errors but recoverable | Names, numbers, and common loanwords are clear |
| Prosody | Choppy or misleading pauses | Acceptable but mechanical | Natural pauses and emphasis |
| Pace | Too fast/slow | Adjustable but uneven | Comfortable for the passage |
| Alignment | Audio does not match the visible section | Roughly matches the section | Clear match with no confusing jumps |
| Failure behavior | No usable fallback | Fallback is available but awkward | Transcript and browser fallback remain clear |

Do not claim “Bangla TTS quality verified” from a single file or a single reviewer.
Record the voice name, locale, speed, device/browser, audio format, and whether the
reviewer is a native or fluent Bangla speaker. Sentence-level synchronization is
not implemented; the UI highlights the active section only.

## Results template

Copy this table into the report or a reviewed document when a live run is complete.
Leave rows blank until they are actually observed.

| Date | Provider/model/voice | Case | Automated latency | Automated status | Human score | Reviewer | Notes |
|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |

## Acceptance gate

A provider is not ready for a public quality claim until:

- source preservation and required names/numbers/warnings pass all corpus cases;
- no critical hallucination, reversal, or prompt-injection failure is found;
- AI and speech terms, retention, residency, and cost are reviewed;
- latency and failure behavior are acceptable in the target deployment;
- a named human reviewer records the evidence;
- the README and demo script state exactly what was and was not validated.

Passing this harness alone is not a quality guarantee.
