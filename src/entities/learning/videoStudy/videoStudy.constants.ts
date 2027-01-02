import { UTC_TIME_ZONE } from "@/shared/lib/timeZone";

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
  /** Nobody can tell whether a person or a machine made it: never shown or treated as either. */
  UNKNOWN: "unknown",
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

/** The person has had as many new videos transcribed today as one person may. */
export const PRACTICE_SENTENCE_UNKNOWN_CODE = "PRACTICE_SENTENCE_UNKNOWN";
export const PRACTICE_ANSWER_ERROR_MESSAGES = {
  [PRACTICE_SENTENCE_UNKNOWN_CODE]: "videoPractice.errors.sentenceUnknown",
} as const;

export const TRANSCRIPT_DAILY_LIMIT_CODE = "VIDEO_TRANSCRIPT_DAILY_LIMIT";
/** Refusals of a new server translation; asking again changes nothing until they lift. */
export const TRANSLATION_DAILY_LIMIT_CODE = "VIDEO_TRANSLATION_DAILY_LIMIT";
export const TRANSLATION_PLATFORM_LIMIT_CODE = "VIDEO_TRANSLATION_PLATFORM_LIMIT";
export const TRANSLATION_TOO_LONG_CODE = "VIDEO_TRANSLATION_TOO_LONG";
export const TRANSCRIPT_REQUEST_ERROR_MESSAGES = {
  [TRANSCRIPT_DAILY_LIMIT_CODE]: "videoStudy.errors.dailyLimit",
} as const;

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
  LISTEN_REPEAT: "LISTEN_REPEAT",
} as const;

/** Wire values of `RecordPracticeAnswerRequest.selfRating`. */
export const PRACTICE_SELF_RATINGS = { HARD: "HARD", OK: "OK", GOOD: "GOOD" } as const;

/** Wire values of `RecordPracticeAnswerRequest.context`. */
export const PRACTICE_CONTEXTS = { SELF_STUDY: "SELF_STUDY", REVIEW: "REVIEW", LESSON: "LESSON" } as const;

/** Wire values of `PracticeAnswerView.outcome`. */
export const PRACTICE_OUTCOMES = { MISSED: "MISSED", SHAKY: "SHAKY", FINE: "FINE" } as const;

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
/** Readings take seconds. After this many answers the worker is late, and an open page asks less often. */
export const READINGS_QUICK_POLLS = 20;
export const READINGS_SLOW_POLL_MS = 30_000;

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

/**
 * The languages a learner can study a video in: what the product offers and counts. Traditional
 * Chinese is a caption variant of Chinese, not another language.
 */
export const STUDY_LANGUAGES = [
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
  /** Written in kana where the sentence has kanji: counted as right, but nothing checked the reading. */
  UNCHECKED: "unchecked",
  /** The word is right except for its accents; it does not count as right. */
  ACCENT: "accent",
} as const;
export type DictationTokenState = (typeof DICTATION_TOKEN_STATES)[keyof typeof DICTATION_TOKEN_STATES];

/** The two ways a Chinese piece is written out; the learner or the teacher picks one. */
export const READING_STYLES = { PINYIN: "pinyin", ZHUYIN: "zhuyin" } as const;
export type ReadingStyle = (typeof READING_STYLES)[keyof typeof READING_STYLES];

export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5] as const;
export const DEFAULT_PLAYBACK_RATE = 1;

/** Default learner profile settings matching `VideoLearner` on the backend. */
export const VIDEO_LEARNER_DEFAULTS = {
  TIME_ZONE: UTC_TIME_ZONE,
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
