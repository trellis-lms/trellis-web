"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export const RECORDER_STATUSES = {
  IDLE: "idle",
  RECORDING: "recording",
  /** The learner refused the microphone prompt. */
  DENIED: "denied",
  /** No microphone is connected. */
  NO_DEVICE: "noDevice",
  FAILED: "failed",
} as const;
export type RecorderStatus = (typeof RECORDER_STATUSES)[keyof typeof RECORDER_STATUSES];

export type RecordedTake = { url: string; durationMs: number };

/** How often the elapsed-time label refreshes while recording. */
const RECORDER_TICK_MS = 200;
const PERMISSION_DENIED_ERRORS = ["NotAllowedError", "SecurityError"];
const NO_DEVICE_ERRORS = ["NotFoundError", "OverconstrainedError"];

const noSubscription = () => () => {};
const detectSupport = () =>
  typeof MediaRecorder !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function";

/**
 * Records the learner's voice with `MediaRecorder`. The microphone is requested only when `start`
 * is called, every track is stopped as soon as recording ends (so the browser's indicator goes
 * off), and the take stays an in-memory blob URL that is revoked when discarded or on unmount.
 * Nothing is written to storage.
 */
export function useRecorder(): {
  isSupported: boolean;
  status: RecorderStatus;
  elapsedMs: number;
  take: RecordedTake | undefined;
  start: () => Promise<void>;
  stop: () => void;
  discard: () => void;
} {
  const isSupported = useSyncExternalStore(noSubscription, detectSupport, () => false);
  const [status, setStatus] = useState<RecorderStatus>(RECORDER_STATUSES.IDLE);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [take, setTake] = useState<RecordedTake | undefined>(undefined);
  const recorderRef = useRef<MediaRecorder | undefined>(undefined);
  const streamRef = useRef<MediaStream | undefined>(undefined);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);
  const takeUrlRef = useRef<string | undefined>(undefined);
  const isMountedRef = useRef(true);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = undefined;
    if (timerRef.current !== undefined) window.clearInterval(timerRef.current);
    timerRef.current = undefined;
  }, []);

  const revokeTake = useCallback(() => {
    if (takeUrlRef.current) URL.revokeObjectURL(takeUrlRef.current);
    takeUrlRef.current = undefined;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      releaseStream();
      revokeTake();
    };
  }, [releaseStream, revokeTake]);

  const start = useCallback(async () => {
    if (!isSupported || recorderRef.current?.state === "recording") return;
    revokeTake();
    setTake(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // The learner may leave the tab while the permission prompt is open; the unmount cleanup has
      // already run then, so release the late stream here or the microphone stays on.
      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const durationMs = Date.now() - startedAtRef.current;
        releaseStream();
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        const url = URL.createObjectURL(blob);
        takeUrlRef.current = url;
        setTake({ url, durationMs });
        setStatus(RECORDER_STATUSES.IDLE);
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      timerRef.current = window.setInterval(
        () => setElapsedMs(Date.now() - startedAtRef.current),
        RECORDER_TICK_MS,
      );
      recorder.start();
      setStatus(RECORDER_STATUSES.RECORDING);
    } catch (error) {
      releaseStream();
      const name = error instanceof DOMException ? error.name : "";
      if (PERMISSION_DENIED_ERRORS.includes(name)) setStatus(RECORDER_STATUSES.DENIED);
      else if (NO_DEVICE_ERRORS.includes(name)) setStatus(RECORDER_STATUSES.NO_DEVICE);
      else setStatus(RECORDER_STATUSES.FAILED);
    }
  }, [isSupported, releaseStream, revokeTake]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }, []);

  const discard = useCallback(() => {
    revokeTake();
    setTake(undefined);
    setStatus(RECORDER_STATUSES.IDLE);
  }, [revokeTake]);

  return { isSupported, status, elapsedMs, take, start, stop, discard };
}
