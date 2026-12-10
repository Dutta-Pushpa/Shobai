# Local transcription spike

This is a throwaway measurement page at `/spike/transcribe`. It tests whether
browser-local Whisper is accurate and fast enough for Bangla and English before
Shobai makes audio/video transcription a product feature.

It is not linked from the reader, is marked `noindex`, and is not covered by the
product's capability claims.

## What it currently tests

- Audio file decoding in the browser at 16 kHz mono.
- Whisper Tiny, Base, and Small through Transformers.js in a Web Worker.
- WebGPU, WASM, or automatic backend selection.
- Bangla, English, or the library's English default. Transformers.js 4.3.2 logs
  "No language specified - defaulting to English (en)", so this spike does not
  provide true language auto-detection. Choose Bangla explicitly for Bangla
  audio.
- Transcript text and timestamp chunks.
- TXT, SRT, and VTT export.
- Model download progress, cancel, and retry.
- Real-time factor and Chrome's JS heap size when the browser reports it.

It does not extract audio from video yet. Do that only after the audio results
are useful.

## Run it locally

```sh
npm install
npm run dev
```

Open `http://localhost:3000/spike/transcribe`.

The development CSP allows model downloads from Hugging Face and the WASM
runtime. Production keeps the stricter policy unless the spike is explicitly
enabled:

```sh
# PowerShell
$env:SHOBAI_ENABLE_TRANSCRIPTION_SPIKE = "1"
npm run build
npm start
```

Do not enable that flag in a normal production deployment.

## Test matrix

Use recordings you own or have permission to use. Do not test with private
medical, legal, or personal recordings.

| Category | Minimum cases |
| --- | --- |
| Language | Bangla, English, Bangla-English code-switching |
| Duration | 30 seconds, 2 minutes, 5 minutes |
| Quality | Clean recording, phone recording, background noise |
| Source | Audio file, phone voice note |
| Device | Desktop/laptop, mid-range Android, iPhone if available |
| Browser | Chrome/Edge, Safari, Firefox |
| Network | First model download, then cached repeat run |

Run Tiny first. Run Base and Small only with the same clips so the comparison is
fair. Small is the slowest and uses the most memory; stop if the device becomes
unstable. Record GPU and WASM results separately.

## What to record for each run

| Field | Why |
| --- | --- |
| Language and duration | Normalizes speed and accuracy comparisons |
| Model and backend | Identifies the quality/speed trade-off |
| Device, browser, OS | Exposes device support limits |
| Model load time | Measures first-run friction |
| Transcription time | Measures practical waiting time |
| Real-time factor | Processing seconds divided by audio seconds |
| JS heap after run | Rough memory signal; not a substitute for a device profiler |
| Crash, freeze, or fallback | Shows whether the path is reliable |
| Transcript quality | Manual review after light editing |
| Timestamp drift | Whether SRT/VTT cues are usable |
| Cancel and retry result | Whether the worker can be stopped and restarted |
| Network requests | Confirms media is not uploaded |

For accuracy, use word error rate for English and character error rate (plus
manual review) for Bangla. Bangla word segmentation makes WER alone misleading.
Keep a written reference transcript for every clip.

## Privacy check

1. Open DevTools → Network.
2. Clear the browser cache for the model host.
3. Start a transcription.
4. Confirm requests are only model, tokenizer, configuration, and WASM files.
5. Confirm no request contains the audio file or transcript text.
6. Repeat the run while offline. If the model was cached, it should still work.
7. Clear site data and confirm the cached model and transcript disappear.

## Decision gates

Use the measurements to choose one outcome:

- **Browser-first:** 5-minute clips finish reliably on a normal laptop; Bangla
  is useful after light editing; mobile either works or fails with a clear
  limit; no media leaves the device.
- **Narrow scope:** only short clips are reliable; cap duration and label the
  feature experimental.
- **Self-hosted Whisper:** browser memory or speed is the blocker and a machine
  you control can run longer files.
- **Defer:** Bangla quality, speed, or stability is not good enough for a
  headline feature. Keep transcription as a documented limitation.

Do not claim captions, speech-to-text, or video transcription in the main
product until the corresponding result is actually tested and accepted.

## Cleanup

If the decision is defer or self-host, remove the route, the worker, the spike
CSS, the `@huggingface/transformers` dependency, and the conditional CSP
exception.
