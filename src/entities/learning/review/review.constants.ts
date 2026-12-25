export const REVIEW_RATINGS = { AGAIN: "again", HARD: "hard", GOOD: "good", EASY: "easy" } as const;

export const REVIEW_STATES = {
  NEW: "new",
  LEARNING: "learning",
  REVIEW: "review",
  RELEARNING: "relearning",
  SUSPENDED: "suspended",
} as const;

/** What a card asks. A card's kind follows from its history, not from a setting (see `cardKindFor`). */
export const CARD_KINDS = {
  WORD_TO_MEANING: "wordToMeaning",
  MEANING_TO_WORD: "meaningToWord",
  LISTENING: "listening",
  CLOZE: "cloze",
} as const;

/** A word with the sentences it was met in, or one whole sentence of a video. */
export const REVIEW_CARD_TYPES = { WORD: "word", SENTENCE: "sentence" } as const;

/** A sentence the learner misses while practising a video becomes a card, a few new ones a day. */
export const SENTENCE_CARD_DEFAULTS = { AUTOMATIC: true, NEW_PER_DAY: 5 } as const;
export const SENTENCE_CARD_LIMITS = { MIN_NEW_PER_DAY: 0, MAX_NEW_PER_DAY: 20 } as const;

/** Minutes of study a learner aims for each day. */
export const DAILY_GOAL_MINUTES = { MIN: 5, MAX: 240, DEFAULT: 15 } as const;

export const REVIEW_ACTIONS = {
  SUSPEND: "suspend",
  RESUME: "resume",
  BURY: "bury",
  RESET: "reset",
  DELETE: "delete",
} as const;

/** Stored on every log row, so a later change of algorithm can tell which rows it did not schedule. */
export const REVIEW_ALGORITHM_VERSION = "fsrs-6/ts-fsrs-6.0.1";

/** The deck of words the learner saved outside any lesson. */
export const OWN_DECK_ID = "own";
const VIDEO_DECK_PREFIX = "video-";
/** The sentence cards of one video live in one deck. */
export const videoDeckId = (videoId: string): string => `${VIDEO_DECK_PREFIX}${videoId}`;
export const DEFAULT_REVIEW_LANGUAGE = "en";

export const DAILY_LIMITS = { NEW_CARDS: 10, REVIEWS: 100 } as const;
export const SESSION_BATCH_SIZE = 20;
/** One new card after this many due ones, so a batch is not all new words at the end. */
export const NEW_CARD_EVERY = 4;
/** The study day starts at 04:00 viewer time, so a session after midnight still counts for the evening (D10). */
export const STUDY_DAY_START_HOUR = 4;
/** A learning card due within this window is shown now, as Anki does, instead of waiting out a one-minute step. */
export const LEARN_AHEAD_MINUTES = 20;

export const FSRS_SETTINGS = {
  RETENTION: 0.9,
  MAXIMUM_INTERVAL_DAYS: 365,
  LEARNING_STEPS: ["1m", "10m"],
  RELEARNING_STEPS: ["10m"],
} as const;

export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;
export const MS_PER_DAY = 86_400_000;
/** A card whose interval has reached this many days counts as mature, as in Anki's statistics. */
export const MATURE_INTERVAL_DAYS = 21;
export const STREAK_LOOKBACK_DAYS = 400;
export const REVIEW_CARD_ID_PREFIX = "card-";

/** Where an interval switches unit on a rating button: "10 phút", "3 giờ", "5 ngày", "2 tháng", "1 năm". */
export const INTERVAL_UNITS = {
  MINUTE: "minute",
  HOUR: "hour",
  DAY: "day",
  MONTH: "month",
  YEAR: "year",
} as const;
export const DAYS_PER_MONTH = 30;
export const DAYS_PER_YEAR = 365;

/** How the home groups cards into its one stacked bar. Young and mature split at `MATURE_INTERVAL_DAYS`. */
export const STATE_BUCKETS = {
  NEW: "new",
  LEARNING: "learning",
  YOUNG: "young",
  MATURE: "mature",
  SUSPENDED: "suspended",
} as const;

export const RETENTION_DAYS = 30;
export const FORECAST_DAYS = 14;
/** In place of a batch number: a queue that is not read yet. */
export const NO_BATCH = -1;
/** Answers or due cards of one calendar day read at a time. */
export const DAY_LIST_PAGE_SIZE = 10;
/** The median answer time reads this many of the newest answers, as the server does. */
export const MEDIAN_ANSWERS_READ = 200;
/** Used for the time estimate of a learner who has not answered yet. */
export const DEFAULT_ANSWER_SECONDS = 10;
/** A card with this many lapses or more is "hay quên" (often forgotten) in the word list. */
export const FORGETFUL_LAPSES = 3;
export const WEEKDAYS_PER_WEEK = 7;

export const WORD_SORTS = { DUE: "due", ADDED: "added", LAPSES: "lapses", NAME: "name" } as const;
export const TOPIC_SORTS = { WORDS: "words", DUE: "due", RECENT: "recent", NAME: "name" } as const;
export const ALL_FILTER = "all";
export const FORGETFUL_FILTER = "forgetful";

/** Where a deck of cards comes from. */
export const DECK_KINDS = { LESSON: "lesson", OWN: "own", VIDEO: "video" } as const;

/** The parts of speech a card can carry; each value is also an i18n key segment. */
export const PARTS_OF_SPEECH = ["noun", "verb", "adj", "adv"] as const;
export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];
export const isPartOfSpeech = (value: string): value is PartOfSpeech =>
  (PARTS_OF_SPEECH as readonly string[]).includes(value);

/** Error codes of the backend's review endpoints that a screen answers differently from a generic failure. */
export const REVIEW_ERROR_CODES = {
  CARD_NOT_FOUND: "REVIEW_CARD_NOT_FOUND",
  CARD_CHANGED: "REVIEW_CARD_CHANGED",
  UNDO_REFUSED: "REVIEW_UNDO_REFUSED",
  SENTENCE_KEPT: "REVIEW_SENTENCE_KEPT",
  CARD_VERSION_MISMATCH: "REVIEW_CARD_VERSION_MISMATCH",
  SETTINGS_VERSION_MISMATCH: "REVIEW_SETTINGS_VERSION_MISMATCH",
} as const;

/** How a typed flashcard answer compares with the word. Only `RIGHT` counts as right. */
export const TYPED_ANSWER_RESULTS = {
  RIGHT: "right",
  /** Differs only in accents, tones or voicing marks, which are part of the word. */
  NEAR: "near",
  WRONG: "wrong",
} as const;
export type TypedAnswerResult = (typeof TYPED_ANSWER_RESULTS)[keyof typeof TYPED_ANSWER_RESULTS];
