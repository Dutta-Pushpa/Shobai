"use client";

import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/components/preferences-provider";
import { Icon } from "@/components/ui/icons";
import { STT_LIMITS } from "@/lib/config";

type RecorderState = "idle" | "requesting" | "recording" | "unsupported";

// Opus in WebM (Chrome, Firefox, Edge), Ogg (older Firefox), then MP4/AAC (Safari).
const CANDIDATE_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return undefined;
  }
  return CANDIDATE_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function extensionFor(type: string): string {
  if (type.includes("ogg")) return "ogg";
  if (type.includes("mp4")) return "m4a";
  return "webm";
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function isRecordingSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

/**
 * Records from the microphone with MediaRecorder and hands back an audio File,
 * which then goes through the same transcription path as an uploaded file.
 * The microphone is released as soon as recording stops. Nothing is uploaded
 * until the person presses Transcribe.
 */
export function AudioRecorder({
  onRecorded,
  disabled,
}: {
  onRecorded: (file: File) => void;
  disabled?: boolean;
}) {
  const { t } = usePreferences();
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    // Feature detection must run in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!isRecordingSupported()) setState("unsupported");
    return () => {
      mountedRef.current = false;
      if (timerRef.current) window.clearInterval(timerRef.current);
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        if (recorder.state === "recording") recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function releaseMicrophone() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function start() {
    setError(null);
    setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        releaseMicrophone();
        if (!mountedRef.current) return;
        const type = (recorder.mimeType || mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        setState("idle");
        if (blob.size === 0) {
          setError(t("Nothing was recorded. Check your microphone and try again."));
          return;
        }
        const now = new Date();
        const pad = (value: number) => String(value).padStart(2, "0");
        const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
        onRecorded(new File([blob], `recording-${stamp}.${extensionFor(type)}`, { type }));
      };

      recorder.start(1000);
      setSeconds(0);
      setState("recording");
      timerRef.current = window.setInterval(() => {
        setSeconds((value) => {
          const next = value + 1;
          // Stop at the transcription limit so the file is always accepted.
          if (next >= STT_LIMITS.maxDurationSeconds && recorder.state === "recording") {
            recorder.stop();
          }
          return next;
        });
      }, 1000);
    } catch (caught) {
      releaseMicrophone();
      if (!mountedRef.current) return;
      setState("idle");
      const name = caught instanceof DOMException ? caught.name : "";
      setError(
        name === "NotAllowedError" || name === "SecurityError"
          ? t("Microphone access was blocked. Allow it in your browser's site settings, or upload a file instead.")
          : name === "NotFoundError"
            ? t("No microphone was found. Connect one, or upload a file instead.")
            : t("Recording could not start. Upload a file instead."),
      );
    }
  }

  function stop() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  if (state === "unsupported") {
    return (
      <p className="field-hint">
        {t("Recording is not available in this browser. Upload an audio file instead.")}
      </p>
    );
  }

  return (
    <div className="audio-recorder">
      {state === "recording" ? (
        <button type="button" className="button button-secondary record-button is-recording" onClick={stop}>
          <span className="record-dot" aria-hidden="true" />
          {t("Stop recording")}
        </button>
      ) : (
        <button
          type="button"
          className="button button-secondary record-button"
          onClick={start}
          disabled={disabled || state === "requesting"}
        >
          <Icon name="mic" size={18} />
          {state === "requesting" ? t("Waiting for microphone…") : t("Record with microphone")}
        </button>
      )}
      {state === "recording" ? (
        <p className="record-timer" role="timer" aria-live="off">
          {t("Recording")} {formatClock(seconds)} / {formatClock(STT_LIMITS.maxDurationSeconds)}
        </p>
      ) : null}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
