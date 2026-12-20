export const GAME_PHASES = {
  READY: "ready",
  COUNTDOWN: "countdown",
  PLAYING: "playing",
  DONE: "done",
} as const;
export type GamePhase = (typeof GAME_PHASES)[keyof typeof GAME_PHASES];

/** Timers redraw this often; finer is invisible and only costs renders. */
export const GAME_TICK_MS = 200;
/** The time bar turns to a warning colour for the last seconds. */
export const GAME_HURRY_SECONDS = 10;

/** Motion of the game boards, in seconds (the unit `motion` takes). */
export const GAME_MOTION = {
  /** A question sliding in and the last one sliding out. */
  CARD: 0.2,
  CARD_OFFSET: 32,
  /** Answer tiles arrive one after another. */
  TILE_STAGGER: 0.05,
  TILE_OFFSET: 12,
  /** A wrong answer shakes the board left and right. */
  SHAKE: [0, -10, 10, -6, 6, 0],
  SHAKE_DURATION: 0.35,
  /** A right answer and a score change bump once. */
  BUMP: [1, 1.06, 1],
  SCORE_FROM: 1.35,
  /** The intro: record digits flip in, then the three rules one after another. */
  DIGIT_DELAY: 0.15,
  RULE_DELAY: 0.4,
  RULE_STAGGER: 0.15,
  /** The start button breathes until pressed. */
  PULSE: 1.4,
  /** Countdown numbers land from large and leave growing. */
  COUNT_FROM: 2.2,
  COUNT_OUT: 0.6,
} as const;

/** `motion` skips movement when the reader asked the system for reduced motion. */
export const GAME_REDUCED_MOTION = "user";

/** The race counts down from this before its first question, one step every `STEP_MS`. */
export const RACE_COUNTDOWN = { FROM: 3, STEP_MS: 700 } as const;
/** The record board always shows this many digits, as a scoreboard does. */
export const RECORD_DIGITS = 4;
