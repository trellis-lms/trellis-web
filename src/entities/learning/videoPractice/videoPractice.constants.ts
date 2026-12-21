/** Every value doubles as an i18n key segment under `videoPractice.*`. */

export const EXERCISE_KINDS = {
  LISTEN_REPEAT: "listenRepeat",
  SHADOWING: "shadowing",
  DICTATION: "dictation",
  CLOZE: "cloze",
} as const;

/** What a device must offer for a kind of exercise. */
export const EXERCISE_NEEDS = { LISTEN: "listen", MICROPHONE: "microphone", KEYBOARD: "keyboard" } as const;

/** The one signal mastery and review read, whatever the exercise was. */
export const EXERCISE_OUTCOMES = { MISSED: "missed", SHAKY: "shaky", FINE: "fine" } as const;

export const EXERCISE_CONTEXTS = { SELF_STUDY: "selfStudy", REVIEW: "review", LESSON: "lesson" } as const;

export const FULL_SCORE = 100;
/** Where a 0–100 score turns into an outcome. */
export const EXERCISE_OUTCOME = {
  DICTATION_SHAKY_FROM: 60,
  DICTATION_FINE_FROM: 90,
  /** A cloze is fine only when every blank is right, and missed only when none is. */
  CLOZE_SHAKY_FROM: 1,
  CLOZE_FINE_FROM: FULL_SCORE,
} as const;

export const LISTEN_REPEAT = {
  /** The learner speaks more slowly than the video, so the pause is longer than the sentence. */
  PAUSE_RATIO: 1.2,
  MIN_PAUSE_MS: 1500,
} as const;

export const MASTERY = { NEW: "new", LEARNING: "learning", KNOWN: "known" } as const;
/** Good attempts on this many different study days, with no miss since, make a sentence known. */
export const KNOWN_AFTER_DAYS = 2;
/** This many shaky attempts in a row make a card, as one miss does. */
export const SHAKY_ATTEMPTS_FOR_CARD = 2;

export const PRACTICE_SET_SIZE = 10;
/** Why a sentence is in "practise what you have not got": shown next to it. */
export const PRACTICE_REASONS = {
  DUE: "due",
  MISSED: "missed",
  LEARNING: "learning",
  NEW: "new",
} as const;

/** One more blank for each sentence got right, then the whole sentence by ear. */
export const CLOZE_LADDER = { FIRST: 1, LAST: 3 } as const;
