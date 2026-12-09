/** Every value doubles as an i18n key segment under `videoStudy.*`. */

export const STUDY_MODES = {
  TRANSCRIPT: "transcript",
  SHADOWING: "shadowing",
  DICTATION: "dictation",
  CLOZE: "cloze",
  NOTES: "notes",
  WORDS: "words",
} as const;
export type StudyMode = (typeof STUDY_MODES)[keyof typeof STUDY_MODES];

export const TRACK_KINDS = {
  MANUAL: "manual",
  GENERATED: "generated",
  TRANSLATED: "translated",
} as const;
export type TrackKind = (typeof TRACK_KINDS)[keyof typeof TRACK_KINDS];

export const TRANSCRIPT_STATUSES = {
  PENDING: "pending",
  READY: "ready",
  FAILED: "failed",
} as const;
export type TranscriptStatus = (typeof TRANSCRIPT_STATUSES)[keyof typeof TRANSCRIPT_STATUSES];

/** Mirrors the failure codes the backend contract plans (E1), in camelCase for i18n. */
export const FAILURE_CODES = {
  NO_CAPTIONS: "noCaptions",
  VIDEO_UNAVAILABLE: "videoUnavailable",
  LOGIN_REQUIRED: "loginRequired",
  UPSTREAM_BLOCKED: "upstreamBlocked",
} as const;
export type FailureCode = (typeof FAILURE_CODES)[keyof typeof FAILURE_CODES];

export const CONTENT_LANGUAGES = {
  EN: "en",
  ES: "es",
  VI: "vi",
  /** An uploaded caption file does not say which language it is in. */
  UNKNOWN: "und",
} as const;
export type ContentLanguage = (typeof CONTENT_LANGUAGES)[keyof typeof CONTENT_LANGUAGES];

export const SUBTITLE_VISIBILITY = {
  SHOWN: "shown",
  BLURRED: "blurred",
  HIDDEN: "hidden",
} as const;
export type SubtitleVisibility = (typeof SUBTITLE_VISIBILITY)[keyof typeof SUBTITLE_VISIBILITY];

export const SELF_RATINGS = {
  HARD: "hard",
  OK: "ok",
  GOOD: "good",
} as const;
export type SelfRating = (typeof SELF_RATINGS)[keyof typeof SELF_RATINGS];

export const SHADOWING_STEPS = {
  LISTEN: "listen",
  REPEAT: "repeat",
  COMPARE: "compare",
} as const;
export type ShadowingStep = (typeof SHADOWING_STEPS)[keyof typeof SHADOWING_STEPS];

export const DICTATION_TOKEN_STATES = {
  CORRECT: "correct",
  WRONG: "wrong",
  MISSING: "missing",
  EXTRA: "extra",
} as const;
export type DictationTokenState = (typeof DICTATION_TOKEN_STATES)[keyof typeof DICTATION_TOKEN_STATES];

export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25] as const;
export const DEFAULT_PLAYBACK_RATE = 1;

export const VIDEO_STUDY_LIMITS = {
  /** Shadowing repeat counter range. */
  MIN_REPEATS: 1,
  MAX_REPEATS: 5,
  /** A cloze sentence hides at most this many words. */
  MAX_BLANKS: 3,
  /** Only words at least this long are candidates for a blank. */
  MIN_BLANK_LENGTH: 4,
  /** Largest `.vtt`/`.srt` the browser parses, so a wrong file cannot freeze the tab. */
  MAX_UPLOAD_BYTES: 1_000_000,
  /** Simulated time to fetch captions in the mock (the real call is asynchronous). */
  SIMULATED_FETCH_MS: 1500,
  /** Simulated time to load an already-fetched transcript into the study screen. */
  SIMULATED_LOAD_MS: 500,
  /** Cue length assumed for the last segment of an uploaded file with no end time. */
  FALLBACK_CUE_MS: 3000,
  /** Segments to render at once around the active one for very long transcripts. */
  WINDOW_RADIUS: 60,
  /** Above this many segments the transcript renders only a window around the active one. */
  WINDOW_THRESHOLD: 600,
} as const;

/** Player polling cadence while the video plays; paused videos are not polled. */
export const PLAYER_POLL_MS = 200;
/** Tolerance before the end of a loop at which the player seeks back (poll jitter). */
export const LOOP_END_TOLERANCE_MS = 120;
/** A segment stays highlighted briefly after its end so gaps do not flicker. */
export const ACTIVE_GRACE_MS = 350;

/** The YouTube IFrame API player states we react to. */
export const PLAYER_STATES = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;
export type PlayerState = (typeof PLAYER_STATES)[keyof typeof PLAYER_STATES];
