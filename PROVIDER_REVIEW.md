# Provider Review — Shobai

**Status:** Desk review plus provider-neutral text and Azure speech adapters,
checked 3 Dec 2026. No provider account, API key, live model call, live
synthesis, or human quality evaluation was available. This is not a procurement
decision and does not establish Bangla quality, cost, latency, or privacy terms for
any provider.

## What must be decided

Shobai needs two separate provider decisions:

1. **AI simplification and image description:** a multimodal model that can
   preserve Bangla source meaning, names, numbers, warnings, and uncertainty.
2. **Speech:** a Bangla voice, preferably `bn-BD`, that handles names, numbers,
   English loanwords, and punctuation well enough for a transcript-matched
   reading.

Both must be server-only and paired with a truthful fallback. An
OpenAI-compatible text-adapter interface exists with an 18-second provider timeout
inside the 25-second extraction budget. An Azure TTS adapter exists behind
`GET/POST /api/speech`, with a 20-second provider timeout, 4,000-character chunks,
fixed server-selected voices, and no storage. No provider account, model, terms,
or live quality result has been selected or verified.

## Speech shortlist

| Provider | Bangla support found | Public list price (verify) | Free tier (verify) | Main concern | Status |
|---|---|---|---|---|---|
| Microsoft Azure Speech | `bn-BD` (Bangladesh) and `bn-IN` (India) neural voices | Neural around US$15 per 1M characters | 0.5M neural characters/month | Terms, data residency, and actual `bn-BD` pronunciation not tested | Best desk candidate; adapter implemented, not live-tested |
| Google Cloud Text-to-Speech | `bn-IN` (India); no `bn-BD` found in the voice list | Standard/WaveNet US$4 per 1M; Neural2 US$16; Chirp 3 HD US$30 | 4M Standard/WaveNet; 1M Neural2/Chirp 3 per month | Indian Bengali voice may not match Bangladesh usage; quality untested | Viable cost/quality pilot |
| ElevenLabs | Bengali listed among supported languages | API rates vary by model; reported around US$40–80 per 1M characters | 10k credits/month | Expressive but retention/training terms and Bangla accuracy need review | Quality pilot only |
| Amazon Polly | No Bengali voice in the official voice list | n/a for Bangla | n/a | Cannot synthesize Bangla | Not suitable |
| Browser `SpeechSynthesis` | Depends on voices installed on the device | Free to the app | n/a | No server control, inconsistent availability, may use a network service | Current fallback, not a validated provider |

Sources checked 27 Nov 2026:

- Azure language/voice support: <https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts>
- Azure pricing: <https://azure.microsoft.com/en-us/pricing/details/speech/>
- Google voice list: <https://cloud.google.com/text-to-speech/docs/list-voices-and-types>
- Google pricing: <https://cloud.google.com/text-to-speech/pricing>
- ElevenLabs Bengali: <https://elevenlabs.io/text-to-speech/bengali>
- ElevenLabs pricing: <https://elevenlabs.io/pricing>
- Amazon Polly voices: <https://docs.aws.amazon.com/polly/latest/dg/available-voices.html>

## AI simplification and vision shortlist

No model is shortlisted yet. The candidates are the major multimodal providers
(OpenAI, Anthropic, Google Gemini, and Azure OpenAI), but the following are
unknown:

- Bangla simplification quality and factual preservation.
- Image/diagram description quality and uncertainty behavior.
- Input/output pricing at the 60,000-character limit.
- Retention, training, residency, and abuse-monitoring terms.
- Rate limits and latency under the 25-second request timeout.

A provider must not be selected from marketing pages alone. The evaluation must
use the same permissioned/public sample set for every candidate and include
human review by Bangla speakers. The current adapter accepts any compatible
chat-completions endpoint; it does not claim that any listed candidate supports
the required JSON mode, vision, Bangla quality, or retention terms.

## Evaluation gates

A provider is eligible only after all of these are recorded:

- [ ] Written retention/training terms and a data-processing agreement suitable
      for uploaded educational content.
- [ ] Server-only credentials; no browser key exposure.
- [ ] Bangla review of at least 20–30 samples covering names, numbers, dates,
      units, negation, warnings, English loanwords, and dialect variation.
- [ ] Image/diagram review where descriptions are enabled; uncertainty must be
      explicit.
- [ ] Measured latency and cost at the documented input limit.
- [ ] A tested fallback: keep source and transcript visible, do not autoplay, and
      show an unavailable state when speech or AI fails.
  - Deterministic AI fallback states are implemented and tested; a live provider
    outage test is still open.
- [ ] A documented decision that does not claim quality beyond the sample.

## Current decision

No AI model or server-side TTS provider is selected or live-validated. The build
contains an optional OpenAI-compatible text-adaptation adapter and an optional
Azure speech adapter. Neither is enabled without server credentials, and neither
has produced a reviewed live sample. Source text, transcript, and browser speech
remain available when AI or server speech is off or fails. This is intentional
until the gates above are met.
