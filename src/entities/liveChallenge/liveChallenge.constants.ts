export const LIVE_PHASES = {
  LOBBY: "lobby",
  /** The question is shown without its answers for a moment, so everybody has read it when time starts. */
  PREPARE: "prepare",
  OPEN: "open",
  CLOSING: "closing",
  REVEAL: "reveal",
  FINISHED: "finished",
  CANCELLED: "cancelled",
} as const;
export type LivePhase = (typeof LIVE_PHASES)[keyof typeof LIVE_PHASES];

export const LIVE_QUESTION_KINDS = {
  SINGLE: "single",
  MULTIPLE: "multiple",
  TRUE_FALSE: "trueFalse",
} as const;
export type LiveQuestionKind = (typeof LIVE_QUESTION_KINDS)[keyof typeof LIVE_QUESTION_KINDS];

/** The two option ids of a true/false question; their labels are copy, not question text. */
export const LIVE_TRUTH_OPTIONS = { TRUE: "true", FALSE: "false" } as const;

export const LIVE_LIMITS = {
  MAX_PLAYERS: 50,
  MAX_QUESTIONS: 50,
  /** How many places the shared board lists. */
  BOARD_PLACES: 5,
  MAX_POINTS: 1000,
} as const;

/** The answer times a teacher picks from, in seconds. */
export const LIVE_SECONDS_CHOICES = [10, 20, 30, 45, 60, 90, 120] as const;
export const LIVE_DEFAULT_SECONDS = 20;

export const LIVE_TIMING = {
  PREPARE_MS: 3_000,
  SAVING_MS: 500,
  /** After a close the answers are shown first, then the board, then the next question comes by itself. */
  REVEAL_ANSWERS_MS: 4_000,
  REVEAL_BOARD_MS: 6_000,
} as const;

/** What happened to one question of one player. */
export const LIVE_ANSWER_STATES = { RIGHT: "right", WRONG: "wrong", NONE: "none" } as const;
export type LiveAnswerState = (typeof LIVE_ANSWER_STATES)[keyof typeof LIVE_ANSWER_STATES];
