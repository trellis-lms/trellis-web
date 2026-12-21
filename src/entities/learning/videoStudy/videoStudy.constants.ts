/** Every value doubles as an i18n key segment under `videoStudy.*`. */

export const STUDY_PANELS = {
  TRANSCRIPT: "transcript",
  PRACTICE: "practice",
  NOTES: "notes",
  WORDS: "words",
  /** "My practice": the learner's latest answer in each sentence of this video. */
  HISTORY: "history",
} as const;
export type StudyPanel = (typeof STUDY_PANELS)[keyof typeof STUDY_PANELS];

export const TRACK_KINDS = {
  MANUAL: "manual",
  GENERATED: "generated",
  TRANSLATED: "translated",
  /** Written in this browser by Whisper while the learner played the video (listening mode). */
  CAPTURED: "captured",
} as const;
export type TrackKind = (typeof TRACK_KINDS)[keyof typeof TRACK_KINDS];

export const TRANSCRIPT_STATUSES = {
  PENDING: "pending",
  READY: "ready",
  FAILED: "failed",
} as const;
export type TranscriptStatus = (typeof TRANSCRIPT_STATUSES)[keyof typeof TRANSCRIPT_STATUSES];

/** The backend's failure codes (`TranscriptView.failureCode`), in camelCase for i18n. */
export const FAILURE_CODES = {
  NO_CAPTIONS: "noCaptions",
  VIDEO_UNAVAILABLE: "videoUnavailable",
  LOGIN_REQUIRED: "loginRequired",
  LANGUAGE_UNAVAILABLE: "languageUnavailable",
  UPSTREAM_BLOCKED: "upstreamBlocked",
  UPSTREAM_ERROR: "upstreamError",
} as const;
export type FailureCode = (typeof FAILURE_CODES)[keyof typeof FAILURE_CODES];

/** Wire values of `TranscriptView.status`. */
export const BACKEND_TRANSCRIPT_STATUSES = {
  PENDING: "PENDING",
  READY: "READY",
  FAILED: "FAILED",
} as const;

/** Wire values of `Track.kind`. */
export const BACKEND_TRACK_KINDS = { MANUAL: "MANUAL", GENERATED: "GENERATED" } as const;

/** Wire values of `RecordPracticeAnswerRequest.kind`. */
export const PRACTICE_EXERCISE_KINDS = {
  FILL_BLANK: "FILL_BLANK",
  DICTATION: "DICTATION",
  SHADOWING: "SHADOWING",
} as const;

/** The study mode that redoes each kind of exercise. */
export const PRACTICE_KIND_MODES = {
  [PRACTICE_EXERCISE_KINDS.FILL_BLANK]: STUDY_MODES.CLOZE,
  [PRACTICE_EXERCISE_KINDS.DICTATION]: STUDY_MODES.DICTATION,
  [PRACTICE_EXERCISE_KINDS.SHADOWING]: STUDY_MODES.SHADOWING,
} as const;

/** Wire values of `TranslationView.engine`. */
export const TRANSLATION_ENGINES = {
  BROWSER_ON_DEVICE: "BROWSER_ON_DEVICE",
  SERVER_MACHINE: "SERVER_MACHINE",
} as const;

/** Wire values of `TranslationRequestView.failureCode`; every one can be asked again later. */
export const TRANSLATION_FAILURE_CODES = {
  NOT_CONFIGURED: "NOT_CONFIGURED",
  OUTPUT_INVALID: "OUTPUT_INVALID",
  UPSTREAM_ERROR: "UPSTREAM_ERROR",
} as const;

/** How often a pending server translation is asked for; a 10-minute video takes tens of seconds. */
export const TRANSLATION_POLL_MS = 3000;

/** How often a pending transcript is asked for again; the worker usually answers within seconds. */
export const TRANSCRIPT_POLL_MS = 1500;

/** Suffix of the track id of auto-generated captions (`en-auto`), so both kinds can coexist. */
export const GENERATED_TRACK_SUFFIX = "-auto";

export const CONTENT_LANGUAGES = {
  EN: "en",
  ES: "es",
  VI: "vi",
  ZH: "zh",
  ZH_TW: "zh-TW",
  JA: "ja",
  KO: "ko",
  RU: "ru",
  FR: "fr",
  DE: "de",
  PT: "pt",
  IT: "it",
  /** An uploaded caption file does not say which language it is in. */
  UNKNOWN: "und",
} as const;
export type ContentLanguage = (typeof CONTENT_LANGUAGES)[keyof typeof CONTENT_LANGUAGES];

/** Languages written without spaces, whose words are short: blanks use a shorter minimum length. */
export const CJK_LANGUAGES: readonly string[] = [
  CONTENT_LANGUAGES.ZH,
  CONTENT_LANGUAGES.JA,
  CONTENT_LANGUAGES.KO,
];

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

/** Default learner profile settings matching `VideoLearner` on the backend. */
export const VIDEO_LEARNER_DEFAULTS = {
  TIME_ZONE: "UTC",
  DAILY_NEW_LIMIT: 20,
  DAILY_REVIEW_LIMIT: 200,
  MAX_DAILY_NEW_LIMIT: 500,
  MAX_DAILY_REVIEW_LIMIT: 2000,
} as const;

export const VIDEO_STUDY_LIMITS = {
  /** Shadowing repeat counter range. */
  MIN_REPEATS: 1,
  MAX_REPEATS: 5,
  /** A cloze sentence hides at most this many words. */
  MAX_BLANKS: 3,
  /** Only words at least this long are candidates for a blank. */
  MIN_BLANK_LENGTH: 4,
  /** The same rule for Chinese, Japanese and Korean, whose words are one to three characters. */
  MIN_BLANK_LENGTH_CJK: 2,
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

export const STUDY_MODES = {
  TRANSCRIPT: "transcript",
  SHADOWING: "shadowing",
  DICTATION: "dictation",
  CLOZE: "cloze",
  /** The learner's own lesson, built from the sentences they saved. */
  SAVED: "saved",
  NOTES: "notes",
  WORDS: "words",
} as const;
export type StudyMode = (typeof STUDY_MODES)[keyof typeof STUDY_MODES];
