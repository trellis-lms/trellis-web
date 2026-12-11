"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import type { PlaybackSample } from "../hooks/useYouTubePlayer";
import { ASR_REQUESTS, ASR_RESPONSES, type AsrRequest, type AsrResponse } from "./asr.messages";
import {
  ASR_MODEL_ID,
  CAPTURE_ERRORS,
  CAPTURE_LANGUAGES,
  CAPTURE_LIMITS,
  CAPTURE_STATUSES,
  type AsrDevice,
  type CaptureError,
  type CaptureLanguage,
  type CaptureStatus,
} from "./capture.constants";
import {
  deleteCapturedTranscript,
  saveCapturedTranscript,
  type CapturedTranscript,
} from "./capturedTranscripts";
import { rms } from "./pcm";
import { PhraseChunker, type AudioChunk } from "./phraseChunker";
import { TabAudioError, readMonoFrames, requestTabAudio } from "./tabAudio";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { LISTENING_SOURCES } from "../shared/studyCapabilities";
import { mergeSegments, toSegments } from "./transcriptMerge";

const WEBGPU: AsrDevice = "webgpu";
const WASM: AsrDevice = "wasm";

export type ModelProgress = { loadedBytes: number; totalBytes: number };

/** A stretch of the video's timeline. */
export type TimeSpan = { startMs: number; endMs: number };

/** What listening is doing right now, refreshed a few times a second for the live feedback. */
export type LiveListening = {
  /** Smoothed loudness of the tab, 0..1; zero means the page hears nothing. */
  level: number;
  /** The part being recorded now, not yet sent to Whisper. */
  heard: TimeSpan | undefined;
};

const IDLE_LIVE: LiveListening = { level: 0, heard: undefined };
/** How much of the previous level survives each frame, so the meter falls smoothly instead of flickering. */
const LEVEL_DECAY = 0.9;

export type TabTranscription = {
  isSupported: boolean;
  status: CaptureStatus;
  error: CaptureError | undefined;
  progress: ModelProgress | undefined;
  /** Parts heard and sent to Whisper but not written yet: how far the transcript trails the video. */
  pendingSpans: readonly TimeSpan[];
  live: LiveListening;
  segments: readonly TranscriptSegment[];
  language: CaptureLanguage;
  setLanguage: (language: CaptureLanguage) => void;
  start: () => Promise<void>;
  stop: () => void;
  clear: () => void;
};

function preferredDevice(): AsrDevice {
  return typeof navigator !== "undefined" && "gpu" in navigator ? WEBGPU : WASM;
}

function isResponse(value: unknown): value is AsrResponse {
  if (typeof value !== "object" || value === null) return false;
  const type: unknown = Reflect.get(value, "type");
  return Object.values(ASR_RESPONSES).some((candidate) => candidate === type);
}

/**
 * Listening mode for one video: shares this tab's audio, cuts it into phrases on the video's
 * timeline while the player plays, and has Whisper (in a worker) write the transcript, which is
 * saved in this browser after every phrase.
 */
export function useTabTranscription(options: {
  videoId: string;
  initial: CapturedTranscript | undefined;
  samplePlayback: () => PlaybackSample | undefined;
}): TabTranscription {
  const { videoId, initial, samplePlayback } = options;
  const [status, setStatus] = useState<CaptureStatus>(CAPTURE_STATUSES.IDLE);
  const [error, setError] = useState<CaptureError | undefined>(undefined);
  const [progress, setProgress] = useState<ModelProgress | undefined>(undefined);
  const [pendingSpans, setPendingSpans] = useState<readonly TimeSpan[]>([]);
  const [live, setLive] = useState<LiveListening>(IDLE_LIVE);
  const [segments, setSegments] = useState<readonly TranscriptSegment[]>(initial?.segments ?? []);
  const [language, setLanguageState] = useState<CaptureLanguage>(initial?.language ?? CAPTURE_LANGUAGES[0]);
  const isSupported = useStudyCapabilities().listening === LISTENING_SOURCES.TAB_AUDIO;

  const workerRef = useRef<Worker | undefined>(undefined);
  const deviceRef = useRef<AsrDevice>(WASM);
  const sessionRef = useRef<
    { abort: AbortController; track: MediaStreamTrack; chunker: PhraseChunker; ticker: number } | undefined
  >(undefined);
  const spansRef = useRef(new Map<number, Omit<AudioChunk, "audio">>());
  const nextChunkIdRef = useRef(0);
  const segmentsRef = useRef<readonly TranscriptSegment[]>(segments);
  const languageRef = useRef(language);

  const syncPending = useCallback(() => {
    setPendingSpans([...spansRef.current.values()].map(({ startMs, endMs }) => ({ startMs, endMs })));
  }, []);

  const persist = useCallback(
    (next: readonly TranscriptSegment[]) => {
      const record: CapturedTranscript = {
        videoId,
        language: languageRef.current,
        model: ASR_MODEL_ID,
        segments: [...next],
        updatedAt: new Date().toISOString(),
      };
      // Losing one save only loses phrases since the last one; the next phrase saves them all.
      saveCapturedTranscript(record).catch(() => undefined);
    },
    [videoId],
  );

  const endSession = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = undefined;
    if (!session) return;
    session.abort.abort();
    window.clearInterval(session.ticker);
    setLive(IDLE_LIVE);
    // The phrase in progress is still worth transcribing.
    session.chunker.flush();
    session.track.stop();
  }, []);

  const stop = useCallback(() => {
    endSession();
    setStatus((current) => (current === CAPTURE_STATUSES.ERROR ? current : CAPTURE_STATUSES.IDLE));
  }, [endSession]);

  const fail = useCallback(
    (code: CaptureError) => {
      endSession();
      setError(code);
      setStatus(CAPTURE_STATUSES.ERROR);
    },
    [endSession],
  );

  const onWorkerMessage = useCallback(
    (event: MessageEvent<unknown>) => {
      const message = event.data;
      if (!isResponse(message)) return;
      switch (message.type) {
        case ASR_RESPONSES.PROGRESS:
          setProgress({ loadedBytes: message.loadedBytes, totalBytes: message.totalBytes });
          return;
        case ASR_RESPONSES.READY:
          setStatus((current) =>
            current === CAPTURE_STATUSES.LOADING_MODEL ? CAPTURE_STATUSES.LISTENING : current,
          );
          return;
        case ASR_RESPONSES.RESULT: {
          const span = spansRef.current.get(message.chunkId);
          spansRef.current.delete(message.chunkId);
          syncPending();
          if (!span) return;
          const next = mergeSegments(segmentsRef.current, span, toSegments(span, message.phrases));
          segmentsRef.current = next;
          setSegments(next);
          persist(next);
          return;
        }
        case ASR_RESPONSES.FAILED:
          if (message.chunkId !== undefined) {
            // One chunk Whisper could not read leaves a gap; listening again to that part fills it.
            spansRef.current.delete(message.chunkId);
            syncPending();
            return;
          }
          if (deviceRef.current === WEBGPU) {
            // A GPU the browser exposes may still lack what the model needs; the CPU path is slower but works.
            deviceRef.current = WASM;
            workerRef.current?.postMessage({ type: ASR_REQUESTS.LOAD, device: WASM } satisfies AsrRequest);
            return;
          }
          fail(CAPTURE_ERRORS.MODEL);
      }
    },
    [fail, persist, syncPending],
  );

  const ensureWorker = useCallback((): Worker => {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(new URL("./asr.worker.ts", import.meta.url), { type: "module" });
    worker.addEventListener("message", onWorkerMessage);
    worker.addEventListener("error", () => fail(CAPTURE_ERRORS.MODEL));
    deviceRef.current = preferredDevice();
    worker.postMessage({ type: ASR_REQUESTS.LOAD, device: deviceRef.current } satisfies AsrRequest);
    workerRef.current = worker;
    return worker;
  }, [fail, onWorkerMessage]);

  const start = useCallback(async () => {
    if (sessionRef.current) return;
    setError(undefined);
    setStatus(CAPTURE_STATUSES.REQUESTING);
    let track: MediaStreamTrack;
    try {
      track = await requestTabAudio();
    } catch (caught) {
      fail(caught instanceof TabAudioError ? caught.code : CAPTURE_ERRORS.UNSUPPORTED);
      return;
    }
    const worker = ensureWorker();
    const chunker = new PhraseChunker((chunk) => {
      const chunkId = nextChunkIdRef.current;
      nextChunkIdRef.current += 1;
      spansRef.current.set(chunkId, { startMs: chunk.startMs, endMs: chunk.endMs, rate: chunk.rate });
      syncPending();
      const request: AsrRequest = {
        type: ASR_REQUESTS.TRANSCRIBE,
        chunkId,
        audio: chunk.audio,
        language: languageRef.current,
      };
      worker.postMessage(request, [chunk.audio.buffer]);
    });
    const abort = new AbortController();
    let lastFrameAt = performance.now();
    let level = 0;
    const ticker = window.setInterval(() => {
      const isSilent = performance.now() - lastFrameAt > CAPTURE_LIMITS.PAUSE_MS;
      // Chromium stops sending frames while the tab is silent, and a pause or seek sends none at
      // all, so without this the phrase in progress would wait for the next sound to be closed.
      if (isSilent || samplePlayback() === undefined) chunker.flush();
      if (isSilent) level = 0;
      setLive({ level, heard: chunker.openSpan() });
    }, CAPTURE_LIMITS.UI_TICK_MS);
    sessionRef.current = { abort, track, chunker, ticker };
    // The learner can end the share from the browser's own bar; that is a stop, not a failure.
    track.addEventListener("ended", stop, { once: true });
    setStatus((current) =>
      current === CAPTURE_STATUSES.REQUESTING ? CAPTURE_STATUSES.LOADING_MODEL : current,
    );
    // A model already loaded answers READY again at once, so the status still moves on.
    worker.postMessage({ type: ASR_REQUESTS.LOAD, device: deviceRef.current } satisfies AsrRequest);
    readMonoFrames(track, abort.signal, (samples, sampleRate) => {
      lastFrameAt = performance.now();
      level = Math.max(rms(samples), level * LEVEL_DECAY);
      const playback = samplePlayback();
      chunker.push(samples, sampleRate, playback?.positionMs, playback?.rate ?? 1);
    }).catch(() => fail(CAPTURE_ERRORS.UNSUPPORTED));
  }, [ensureWorker, fail, samplePlayback, stop, syncPending]);

  const setLanguage = useCallback((next: CaptureLanguage) => {
    languageRef.current = next;
    setLanguageState(next);
  }, []);

  const clear = useCallback(() => {
    segmentsRef.current = [];
    setSegments([]);
    deleteCapturedTranscript(videoId).catch(() => undefined);
  }, [videoId]);

  // The share, its track and the worker are external resources; leaving the page releases them.
  useEffect(
    () => () => {
      endSession();
      workerRef.current?.terminate();
      workerRef.current = undefined;
    },
    [endSession],
  );

  return {
    isSupported,
    status,
    error,
    progress,
    pendingSpans,
    live,
    segments,
    language,
    setLanguage,
    start,
    stop,
    clear,
  };
}
