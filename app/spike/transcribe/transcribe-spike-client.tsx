"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ModelSize = "tiny" | "base" | "small";
type Backend = "auto" | "webgpu" | "wasm";
type Language = "auto" | "bn" | "en";
type Phase = "idle" | "decoding" | "loading" | "transcribing" | "done" | "error";

type TranscriptChunk = {
  timestamp: [number, number | null];
  text: string;
};

type WorkerMessage =
  | {
      type: "download";
      file: string;
      progress: number;
      loaded?: number;
      total?: number;
    }
  | {
      type: "status";
      phase: "loading" | "transcribing";
      message: string;
    }
  | {
      type: "result";
      text: string;
      chunks: TranscriptChunk[];
      loadMs: number;
      inferenceMs: number;
      totalMs: number;
      device: "webgpu" | "wasm";
      model: ModelSize;
    }
  | {
      type: "error";
      message: string;
    };

type TranscriptionResult = {
  text: string;
  chunks: TranscriptChunk[];
  loadMs: number;
  inferenceMs: number;
  totalMs: number;
  device: "webgpu" | "wasm";
  model: ModelSize;
  duration: number;
};

const MAX_DURATION_SECONDS = 600;

function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

function formatSeconds(seconds: number): string {
  return `${seconds.toFixed(2)}s`;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toTimestamp(seconds: number, separator: "," | "."): string {
  const totalMilliseconds = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(totalMilliseconds / 3_600_000);
  const minutes = Math.floor((totalMilliseconds % 3_600_000) / 60_000);
  const wholeSeconds = Math.floor((totalMilliseconds % 60_000) / 1000);
  const milliseconds = totalMilliseconds % 1000;
  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${wholeSeconds.toString().padStart(2, "0")}${separator}${milliseconds
    .toString()
    .padStart(3, "0")}`;
}

function buildCues(
  chunks: TranscriptChunk[],
  fallbackText: string,
  duration: number,
): Array<{ start: number; end: number; text: string }> {
  if (chunks.length === 0) {
    return [{ start: 0, end: duration, text: fallbackText.trim() }];
  }

  return chunks.map((chunk, index) => {
    const start = chunk.timestamp[0] ?? 0;
    const end =
      chunk.timestamp[1] ??
      chunks[index + 1]?.timestamp[0] ??
      Math.max(start + 1, duration);
    return { start, end, text: chunk.text.trim() };
  });
}

function toSrt(chunks: TranscriptChunk[], fallbackText: string, duration: number): string {
  return buildCues(chunks, fallbackText, duration)
    .filter((cue) => cue.text)
    .map(
      (cue, index) =>
        `${index + 1}\n${toTimestamp(cue.start, ",")} --> ${toTimestamp(
          cue.end,
          ",",
        )}\n${cue.text}`,
    )
    .join("\n\n");
}

function toVtt(chunks: TranscriptChunk[], fallbackText: string, duration: number): string {
  const cues = buildCues(chunks, fallbackText, duration)
    .filter((cue) => cue.text)
    .map(
      (cue) =>
        `${toTimestamp(cue.start, ".")} --> ${toTimestamp(cue.end, ".")}\n${
          cue.text
        }`,
    )
    .join("\n\n");
  return `WEBVTT\n\n${cues}`;
}

function downloadText(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function mixToMono(buffer: AudioBuffer): Float32Array {
  if (buffer.numberOfChannels === 1) {
    return new Float32Array(buffer.getChannelData(0));
  }

  const length = buffer.length;
  const mono = new Float32Array(length);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      mono[index] += data[index] / buffer.numberOfChannels;
    }
  }
  return mono;
}

async function decodeAudioFile(file: File): Promise<{
  audio: Float32Array;
  duration: number;
}> {
  const AudioContextConstructor =
    window.AudioContext ??
    (
      window as typeof window & {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext;

  if (!AudioContextConstructor) {
    throw new Error("This browser does not provide the Web Audio API.");
  }

  const arrayBuffer = await file.arrayBuffer();
  let context: AudioContext;
  try {
    context = new AudioContextConstructor({ sampleRate: 16_000 });
  } catch {
    context = new AudioContextConstructor();
  }

  try {
    const buffer = await context.decodeAudioData(arrayBuffer);
    const mono = mixToMono(buffer);

    if (Math.abs(buffer.sampleRate - 16_000) < 1) {
      return { audio: mono, duration: buffer.duration };
    }

    const offline = new OfflineAudioContext(
      1,
      Math.ceil(buffer.duration * 16_000),
      16_000,
    );
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    return {
      audio: new Float32Array(rendered.getChannelData(0)),
      duration: rendered.duration,
    };
  } finally {
    await context.close();
  }
}

function getHeapSizeMb(): number | null {
  const memory = (
    performance as Performance & {
      memory?: { usedJSHeapSize?: number };
    }
  ).memory;
  if (!memory?.usedJSHeapSize) return null;
  return memory.usedJSHeapSize / (1024 * 1024);
}

export function TranscribeSpikeClient() {
  const [file, setFile] = useState<File | null>(null);
  const [audio, setAudio] = useState<Float32Array | null>(null);
  const [duration, setDuration] = useState(0);
  const [model, setModel] = useState<ModelSize>("tiny");
  const [backend, setBackend] = useState<Backend>("auto");
  const [language, setLanguage] = useState<Language>("auto");
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [download, setDownload] = useState<{
    file: string;
    progress: number;
    loaded?: number;
    total?: number;
  } | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [heapSizeMb, setHeapSizeMb] = useState<number | null>(null);
  const [copyStatus, setCopyStatus] = useState("");

  const workerRef = useRef<Worker | null>(null);
  const decodeIdRef = useRef(0);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const realTimeFactor = useMemo(() => {
    if (!result || !result.duration) return null;
    return result.inferenceMs / 1000 / result.duration;
  }, [result]);

  const isBusy = phase === "decoding" || phase === "loading" || phase === "transcribing";

  async function handleFileChange(nextFile: File | null): Promise<void> {
    const decodeId = decodeIdRef.current + 1;
    decodeIdRef.current = decodeId;
    setFile(nextFile);
    setAudio(null);
    setDuration(0);
    setResult(null);
    setError("");
    setMessage("");
    setDownload(null);
    setCopyStatus("");
    setHeapSizeMb(null);

    if (!nextFile) {
      setPhase("idle");
      return;
    }

    setPhase("decoding");
    setMessage("Decoding audio locally. The file is not uploaded.");

    try {
      const decoded = await decodeAudioFile(nextFile);
      if (decodeIdRef.current !== decodeId) return;

      if (decoded.duration > MAX_DURATION_SECONDS) {
        setPhase("error");
        setError(
          `This spike currently limits audio to ${formatDuration(
            MAX_DURATION_SECONDS,
          )}. The file is ${formatDuration(decoded.duration)} long.`,
        );
        return;
      }

      setAudio(decoded.audio);
      setDuration(decoded.duration);
      setPhase("idle");
      setMessage(
        `Ready: ${formatDuration(decoded.duration)} of mono 16 kHz audio decoded in this tab.`,
      );
    } catch (decodeError) {
      if (decodeIdRef.current !== decodeId) return;
      setPhase("error");
      setError(
        `Could not decode this file: ${
          decodeError instanceof Error ? decodeError.message : String(decodeError)
        }`,
      );
    }
  }

  function stopWorker(): void {
    workerRef.current?.terminate();
    workerRef.current = null;
  }

  function handleCancel(): void {
    stopWorker();
    setPhase("idle");
    setMessage("Stopped. No media was uploaded.");
    setDownload(null);
  }

  function handleTranscribe(): void {
    if (!audio) {
      setPhase("error");
      setError("Choose and decode an audio file first.");
      return;
    }

    stopWorker();
    setError("");
    setResult(null);
    setDownload(null);
    setHeapSizeMb(null);
    setCopyStatus("");
    setPhase("loading");
    setMessage("Starting the local worker. The first run downloads the model.");

    const worker = new Worker(new URL("./whisper.worker.ts", import.meta.url), {
      type: "module",
    });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const payload = event.data;
      if (payload.type === "download") {
        setPhase("loading");
        setDownload({
          file: payload.file,
          progress: payload.progress,
          loaded: payload.loaded,
          total: payload.total,
        });
        return;
      }

      if (payload.type === "status") {
        setPhase(payload.phase);
        setMessage(payload.message);
        return;
      }

      if (payload.type === "result") {
        setPhase("done");
        setMessage("Transcription finished locally.");
        setDownload(null);
        setHeapSizeMb(getHeapSizeMb());
        setResult({
          ...payload,
          duration,
        });
        return;
      }

      setPhase("error");
      setError(payload.message);
      setDownload(null);
    };

    worker.onerror = (event) => {
      setPhase("error");
      setError(event.message || "The transcription worker failed.");
      setDownload(null);
    };

    worker.onmessageerror = () => {
      setPhase("error");
      setError("The transcription worker returned an unreadable message.");
      setDownload(null);
    };

    const transferableAudio = new Float32Array(audio);
    worker.postMessage(
      {
        type: "transcribe",
        audio: transferableAudio,
        duration,
        model,
        backend,
        language,
      },
      [transferableAudio.buffer],
    );
  }

  async function handleCopy(): Promise<void> {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopyStatus("Transcript copied.");
    } catch {
      setCopyStatus("Copy failed. Select the text and copy it manually.");
    }
  }

  function handleClear(): void {
    stopWorker();
    decodeIdRef.current += 1;
    setFile(null);
    setAudio(null);
    setDuration(0);
    setPhase("idle");
    setMessage("");
    setDownload(null);
    setError("");
    setResult(null);
    setHeapSizeMb(null);
    setCopyStatus("");
  }

  return (
    <div className="spike-layout">
      <section className="reader-panel" aria-labelledby="spike-input-title">
        <h2 id="spike-input-title">1. Choose a recording</h2>
        <div className="reader-form">
          <div className="form-group">
            <label htmlFor="spike-audio-file">Audio file</label>
            <input
              id="spike-audio-file"
              type="file"
              accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm"
              onChange={(event) => {
                void handleFileChange(event.target.files?.[0] ?? null);
              }}
              disabled={isBusy}
              aria-describedby="spike-audio-hint"
            />
            <p id="spike-audio-hint" className="field-hint">
              MP3, WAV, M4A, OGG, or WebM audio. This stage does not extract
              audio from video yet. Audio is decoded in this tab and is never
              uploaded.
            </p>
          </div>

          {file ? (
            <dl className="spike-file-details">
              <div>
                <dt>File</dt>
                <dd>{file.name}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{formatBytes(file.size)}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{duration ? formatDuration(duration) : "Decoding…"}</dd>
              </div>
            </dl>
          ) : null}

          <fieldset className="form-group">
            <legend>2. Test settings</legend>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="spike-model">Model</label>
                <select
                  id="spike-model"
                  value={model}
                  onChange={(event) => setModel(event.target.value as ModelSize)}
                  disabled={isBusy}
                >
                  <option value="tiny">Tiny — fastest, smallest download</option>
                  <option value="base">Base — slower, usually more accurate</option>
                  <option value="small">
                    Small — slowest, highest memory and accuracy
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="spike-backend">Backend</label>
                <select
                  id="spike-backend"
                  value={backend}
                  onChange={(event) => setBackend(event.target.value as Backend)}
                  disabled={isBusy}
                >
                  <option value="auto">Auto — WebGPU if available</option>
                  <option value="webgpu">WebGPU</option>
                  <option value="wasm">WASM (CPU)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="spike-language">Language</label>
                <select
                  id="spike-language"
                  value={language}
                  onChange={(event) =>
                    setLanguage(event.target.value as Language)
                  }
                  disabled={isBusy}
                >
                  <option value="auto">
                    Auto — currently defaults to English
                  </option>
                  <option value="bn">Bangla</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
            <p className="field-hint">
              WebGPU uses a larger fp32 model download. WASM uses a quantized
              CPU model. Auto falls back to WASM if WebGPU cannot start. This
              Transformers.js version defaults an unspecified language to
              English, so choose Bangla explicitly for Bangla audio.
            </p>
          </fieldset>

          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={handleTranscribe}
              disabled={!audio || isBusy}
            >
              Transcribe locally
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={handleCancel}
              disabled={!isBusy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={handleClear}
              disabled={!file && !result && !error}
            >
              Clear
            </button>
          </div>

          {download ? (
            <div className="spike-progress">
              <progress
                max={100}
                value={Math.round(download.progress * 100)}
                aria-label="Model download progress"
              />
              <p className="field-hint">
                Downloading {download.file}:{" "}
                {Math.round(download.progress * 100)}%
                {download.loaded && download.total
                  ? ` (${formatBytes(download.loaded)} of ${formatBytes(
                      download.total,
                    )})`
                  : ""}
              </p>
            </div>
          ) : null}

          <div className="status-region" role="status" aria-live="polite">
            {message}
          </div>

          {error ? (
            <div className="error-summary" role="alert">
              <strong>Could not complete the test</strong>
              <p>{error}</p>
            </div>
          ) : null}

          <p className="privacy-note">
            Privacy check: after the model downloads, open DevTools → Network
            and confirm no request contains your audio. The only expected
            requests are model files from Hugging Face and the cached model on a
            repeat run.
          </p>
        </div>
      </section>

      <section className="reader-panel" aria-labelledby="spike-result-title">
        <h2 id="spike-result-title">3. Inspect the result</h2>

        {!result ? (
          <div className="spike-empty">
            <p>
              No transcript yet. Choose a short Bangla or English clip, run it,
              and compare the text and timestamps with the recording.
            </p>
            <p className="field-hint">
              Start with 30–60 seconds. Then test a 2–5 minute file, a noisier
              recording, and the same clip in another browser or device.
            </p>
            <details>
              <summary>What should I record?</summary>
              <ul>
                <li>One clean Bangla clip and one clean English clip.</li>
                <li>One Bangla-English code-switching clip.</li>
                <li>One phone recording with background noise.</li>
                <li>
                  A written reference transcript you own or have permission to
                  use.
                </li>
              </ul>
            </details>
          </div>
        ) : (
          <div className="spike-result">
            <dl className="spike-metrics">
              <div>
                <dt>Model</dt>
                <dd>
                  {result.model} · {result.device.toUpperCase()}
                </dd>
              </div>
              <div>
                <dt>Audio</dt>
                <dd>{formatDuration(result.duration)}</dd>
              </div>
              <div>
                <dt>Model load</dt>
                <dd>{formatSeconds(result.loadMs / 1000)}</dd>
              </div>
              <div>
                <dt>Transcription</dt>
                <dd>{formatSeconds(result.inferenceMs / 1000)}</dd>
              </div>
              <div>
                <dt>Real-time factor</dt>
                <dd>
                  {realTimeFactor ? `${realTimeFactor.toFixed(2)}×` : "—"}
                </dd>
              </div>
              <div>
                <dt>JS heap after run</dt>
                <dd>{heapSizeMb ? `${heapSizeMb.toFixed(0)} MB` : "Not reported"}</dd>
              </div>
            </dl>

            <p className="field-hint">
              Real-time factor is processing time divided by audio duration.
              Lower is better. Below 1× is faster than playback.
            </p>

            <div className="form-group">
              <label htmlFor="spike-transcript">Transcript (editable)</label>
              <textarea
                id="spike-transcript"
                value={result.text}
                onChange={(event) => {
                  setResult((current) =>
                    current ? { ...current, text: event.target.value } : current,
                  );
                }}
                rows={12}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  void handleCopy();
                }}
              >
                Copy transcript
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  downloadText(
                    "shobai-spike-transcript.txt",
                    result.text,
                    "text/plain;charset=utf-8",
                  );
                }}
              >
                Download TXT
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  downloadText(
                    "shobai-spike-captions.srt",
                    toSrt(result.chunks, result.text, result.duration),
                    "application/x-subrip;charset=utf-8",
                  );
                }}
              >
                Download SRT
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  downloadText(
                    "shobai-spike-captions.vtt",
                    toVtt(result.chunks, result.text, result.duration),
                    "text/vtt;charset=utf-8",
                  );
                }}
              >
                Download VTT
              </button>
            </div>

            {copyStatus ? (
              <p className="field-hint" role="status">
                {copyStatus}
              </p>
            ) : null}

            <div className="spike-chunks">
              <h3>Timestamped segments</h3>
              {result.chunks.length === 0 ? (
                <p className="field-hint">
                  The model returned text without timestamp chunks.
                </p>
              ) : (
                <ol>
                  {result.chunks.map((chunk, index) => (
                    <li key={`${chunk.timestamp[0]}-${index}`}>
                      <span className="spike-time">
                        {formatDuration(chunk.timestamp[0])}
                        {chunk.timestamp[1] !== null
                          ? `–${formatDuration(chunk.timestamp[1])}`
                          : ""}
                      </span>
                      <span>{chunk.text.trim()}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
