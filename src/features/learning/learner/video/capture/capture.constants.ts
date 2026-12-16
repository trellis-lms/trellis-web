import { CONTENT_LANGUAGES, type ContentLanguage } from "@/entities/learning/videoStudy/videoStudy.constants";

/**
 * Listening mode: the page records its own tab's audio while the YouTube player plays and turns it
 * into a transcript with Whisper running in the browser. Nothing is uploaded; only the model files
 * are downloaded (once, then kept by the browser's Cache API).
 */

/** Track id of the transcript produced by listening; also the `track` query value that opens it. */
export const CAPTURE_TRACK_ID = "listen";

/** Multilingual Whisper, ONNX export maintained alongside Transformers.js. */
export const ASR_MODEL_ID = "onnx-community/whisper-base";

/** Weights per backend: WebGPU keeps the encoder in full precision (q4 encoders lose accuracy). */
export const ASR_DTYPES = {
  webgpu: { encoder_model: "fp32", decoder_model_merged: "q4" },
  wasm: { encoder_model: "q8", decoder_model_merged: "q8" },
} as const;
export type AsrDevice = keyof typeof ASR_DTYPES;

/** Whisper's feature extractor expects 16 kHz mono. */
export const ASR_SAMPLE_RATE = 16_000;

/** The languages a learner may ask Whisper for; the content languages minus "unknown". */
export const CAPTURE_LANGUAGES = [
  CONTENT_LANGUAGES.EN,
  CONTENT_LANGUAGES.ZH,
  CONTENT_LANGUAGES.JA,
  CONTENT_LANGUAGES.KO,
  CONTENT_LANGUAGES.ES,
  CONTENT_LANGUAGES.VI,
  CONTENT_LANGUAGES.RU,
  CONTENT_LANGUAGES.FR,
  CONTENT_LANGUAGES.DE,
  CONTENT_LANGUAGES.PT,
  CONTENT_LANGUAGES.IT,
] as const;
export type CaptureLanguage = (typeof CAPTURE_LANGUAGES)[number];

export function isCaptureLanguage(value: ContentLanguage | string): value is CaptureLanguage {
  return CAPTURE_LANGUAGES.some((candidate) => candidate === value);
}

export const CAPTURE_LIMITS = {
  /**
   * A chunk is not cut on a pause before this much audio. Shorter chunks reach the transcript
   * sooner; much shorter ones lose the context Whisper needs and cut phrases in two.
   */
  MIN_CHUNK_MS: 3_000,
  /** Hard cut, well inside Whisper's 30 s window, so a talk without pauses still appears every few seconds. */
  MAX_CHUNK_MS: 10_000,
  /** Trailing quiet that counts as a pause between phrases. */
  PAUSE_MS: 300,
  /** How often the level meter and the live rows refresh while listening. */
  UI_TICK_MS: 150,
  /** RMS under which audio counts as quiet (full scale is 1). */
  QUIET_RMS: 0.012,
  /** A chunk this short when playback stops is dropped: Whisper invents words for fragments. */
  MIN_FLUSH_MS: 1_200,
  /** Player time and audio time may disagree by this much before the chunk is treated as a seek. */
  SEEK_TOLERANCE_MS: 1_500,
} as const;

export const CAPTURE_STATUSES = {
  IDLE: "idle",
  /** Waiting for the browser's share dialog. */
  REQUESTING: "requesting",
  LOADING_MODEL: "loadingModel",
  LISTENING: "listening",
  ERROR: "error",
} as const;
export type CaptureStatus = (typeof CAPTURE_STATUSES)[keyof typeof CAPTURE_STATUSES];

/** Every value is an i18n key under `videoStudy.capture.errors`. */
export const CAPTURE_ERRORS = {
  /** No tab-audio capture (Firefox, Safari, mobile) or no audio-frame reader. */
  UNSUPPORTED: "unsupported",
  /** The learner closed the share dialog or the browser refused it. */
  DENIED: "denied",
  /** A share without audio: another surface was picked or "share tab audio" was off. */
  NO_AUDIO: "noAudio",
  MODEL: "model",
} as const;
export type CaptureError = (typeof CAPTURE_ERRORS)[keyof typeof CAPTURE_ERRORS];

/** Whisper fills silence and music with these; a segment that is only one of them is dropped. */
export const NON_SPEECH_PATTERN =
  /^[\s([{♪♫*-]*(music|applause|laughter|silence|noise|blank_audio|♪|♫)*[\s)\]}♪♫*.-]*$/i;

/**
 * What Whisper writes for music or silence when a chunk has no speech. Dropped only when it is the
 * whole result of a chunk, so the same words inside real speech are kept.
 */
export const SILENCE_HALLUCINATIONS: readonly string[] = ["you", "thank you", "thanks for watching", "bye"];

/** Level meter thresholds (RMS, full scale 1): each bar lights above its own. */
export const LEVEL_THRESHOLDS = [0.008, 0.02, 0.04, 0.07, 0.11] as const;
