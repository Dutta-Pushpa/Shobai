# Local transcription spike: first results

Date: 2026-12-09

Environment:

- Windows 11 (10.0.22631)
- Microsoft Edge 158.0.4370.61, headless via Playwright
- Intel Core i7-1165G7, 8 GB RAM
- Backend: WASM (no WebGPU adapter in this headless run)
- Models: `onnx-community/whisper-tiny`, `whisper-base`, `whisper-small`
- Transformers.js 4.3.2
- Audio was decoded to 16 kHz mono in the page and never uploaded.

## What worked

- The throwaway page, Web Worker, model download, transcription, timestamps,
  TXT/SRT/VTT export, cancel path, and CSP setup all built and ran.
- English, Whisper Tiny, 13.2-second public sample:
  - Transcript: "I have a dream. One day, this nation will rise up, live out the
    true meaning of its dream."
  - Model load: 13.0 s
  - Transcription: 10.9 s
  - Real-time factor: 0.84×
  - Two timestamp chunks.
- Network inspection showed only model, tokenizer, configuration, and WASM
  requests. No audio or transcript was sent to the server.
- A second run of the same English clip in the same browser context made zero
  external requests and reduced model load from 13.9 s to 4.7 s. The browser
  cache is working.

## What failed

Bangla is the blocking result.

| Source | Model | Backend | Duration | RTF | Output |
| --- | --- | --- | ---: | ---: | --- |
| Synthetic Bangla TTS | Tiny | WASM | 5 s | 2.02× | Latin transliteration, partly wrong |
| Synthetic Bangla TTS | Base | WASM | 5 s | 4.80× | Arabic-script output, wrong |
| Synthetic Bangla TTS | Small | WASM | 5 s | 14.48× | Devanagari output, wrong |
| Common Voice Bengali (clean read sentence) | Tiny | WASM | 5.7 s | 1.92× | Latin transliteration: "egooloi tar andolojatecrecateeer server.seg.hallach.hino." |
| Common Voice Bengali (clean read sentence) | Base | WASM | 5.7 s | 3.61× | Diacritic transliteration: "Ṭhagul oitār anturjātik līketer sarmose skhalla chīnō." |
| Common Voice Bengali (clean read sentence) | Small | WASM | 5.7 s | 43.00× | Degenerated repetition of a single character |
| Bengali dialect clip (Ben-10) | Tiny | WASM | 19.3 s | 3.74× | English hallucination repeated for the whole clip |
| Bengali dialect clip (Ben-10) | Base | WASM | 19.3 s | 5.28× | Repeating nonsense phrase |

Reference for the clean Common Voice sentence: "এগুলোই তার আন্তর্জাতিক
ক্রিকেটের সর্বশেষ খেলা ছিল।" Tiny and Base recovered some sounds but not usable
Bengali text. Small was both unusably slow and broken on this run.

Also note: Transformers.js 4.3.2 logs "No language specified - defaulting to
English (en)" when the UI uses auto-detect. The spike page's "auto" option is
therefore not real language detection; it is English. The UI and docs should say
so.

## Decision from this first pass

Do not make audio/video transcription a headline Shobai feature yet.

- English browser-local transcription is promising on a short clip with Tiny,
  but one clip is not enough to ship.
- Bangla browser-local transcription is not usable at Tiny/Base on these samples.
  Small (`q8`, WASM) degenerated and ran at 43× real time.
- A clean Bangla sample still failed, so this is not only a noise or dialect
  problem, although dialect clips were worse.
- The 8 GB, four-core laptop is a realistic low-to-mid device; performance on
  phones is likely worse.
- WebGPU was not available in the headless test. It still needs a real-device
  run before it can change the decision.

Next step if transcription continues:

1. Run Whisper Small with a non-q8 or a different runtime on the same Bangla
   clips to separate model quality from quantization failure.
2. Add real-device WebGPU tests on a laptop and at least one phone.
3. Test a clean 2-5 minute English clip for memory and thermal behavior.
4. If Bangla still fails, keep transcription out of the product or scope it to
   English only, clearly labelled as experimental.

Do not advertise captions, speech-to-text, or video transcription from this
result.
