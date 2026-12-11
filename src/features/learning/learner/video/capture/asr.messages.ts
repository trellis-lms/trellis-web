import type { AsrDevice, CaptureLanguage } from "./capture.constants";

/** The page <-> Whisper worker protocol. Times inside a chunk are seconds from the chunk's start. */

export const ASR_REQUESTS = { LOAD: "load", TRANSCRIBE: "transcribe" } as const;
export const ASR_RESPONSES = {
  PROGRESS: "progress",
  READY: "ready",
  RESULT: "result",
  FAILED: "failed",
} as const;

export type AsrRequest =
  | { type: typeof ASR_REQUESTS.LOAD; device: AsrDevice }
  | {
      type: typeof ASR_REQUESTS.TRANSCRIBE;
      chunkId: number;
      /** 16 kHz mono PCM; transferred, so the page must not reuse the buffer. */
      audio: Float32Array;
      language: CaptureLanguage;
    };

export type AsrPhrase = { text: string; startSeconds: number; endSeconds: number | undefined };

export type AsrResponse =
  | { type: typeof ASR_RESPONSES.PROGRESS; loadedBytes: number; totalBytes: number }
  | { type: typeof ASR_RESPONSES.READY; device: AsrDevice }
  | { type: typeof ASR_RESPONSES.RESULT; chunkId: number; phrases: AsrPhrase[] }
  /** `chunkId` is absent when loading the model failed. */
  | { type: typeof ASR_RESPONSES.FAILED; chunkId: number | undefined; message: string };
