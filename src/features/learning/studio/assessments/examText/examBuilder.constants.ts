/** The dialogs the exam builder opens, one at a time. */
export const EXAM_DIALOGS = { POINTS: "points", INFO: "info", BANK: "bank", SUMMARY: "summary" } as const;
export type ExamDialog = (typeof EXAM_DIALOGS)[keyof typeof EXAM_DIALOGS];

/** What a question card's buttons and menu ask the page to do. */
export const QUESTION_ACTIONS = {
  DUPLICATE: "duplicate",
  MOVE_UP: "moveUp",
  MOVE_DOWN: "moveDown",
  DELETE: "delete",
  SWAP: "swap",
} as const;
export type QuestionAction = (typeof QUESTION_ACTIONS)[keyof typeof QUESTION_ACTIONS];

/** The template key of the whole sample exam, next to the per-type ones. */
export const FULL_TEMPLATE = "full";

/** Presentation choices shared by the builder's menus, popovers and segmented controls. */
export const EXAM_PRESENTATION = {
  MENU_ALIGNMENT: "end",
  POPOVER_PLACEMENT: "below",
  FILL: "fill",
  DESTRUCTIVE: "destructive",
  MENU_SIZE: "sm",
  MENU_VARIANT: "ghost",
} as const;

/** The two ways to look at the same exam: write it, or review it as flashcards. */
export const EXAM_MODES = { EDIT: "edit", FLASHCARDS: "flashcards", GAMES: "games" } as const;
export type ExamMode = (typeof EXAM_MODES)[keyof typeof EXAM_MODES];

/** A self-rating after a card is turned; each value is also an i18n key segment. */
export const FLASHCARD_RATINGS = { AGAIN: "again", KNOWN: "known" } as const;
export type FlashcardRating = (typeof FLASHCARD_RATINGS)[keyof typeof FLASHCARD_RATINGS];

/** Keyboard shortcuts of the review deck. */
export const FLASHCARD_KEYS = {
  FLIP: " ",
  PREVIOUS: "ArrowLeft",
  NEXT: "ArrowRight",
  AGAIN: "1",
  KNOWN: "2",
} as const;

/** The review games built from an exam; each value is also an i18n key segment. */
export const EXAM_GAMES = { TIME_ATTACK: "timeAttack", SPACED: "spaced", ARENA: "arena" } as const;
export type ExamGame = (typeof EXAM_GAMES)[keyof typeof EXAM_GAMES];

export const GAME_PHASES = { READY: "ready", PLAYING: "playing", DONE: "done" } as const;
export type GamePhase = (typeof GAME_PHASES)[keyof typeof GAME_PHASES];

export const ARENA_PHASES = {
  LOBBY: "lobby",
  QUESTION: "question",
  REVEAL: "reveal",
  BOARD: "board",
  PODIUM: "podium",
} as const;
export type ArenaPhase = (typeof ARENA_PHASES)[keyof typeof ARENA_PHASES];

/** Where learners join a live round in the mock; a placeholder host, never a real one. */
export const ARENA_JOIN_HOST = "trellis.example.test/join";
/** Room codes are six digits, as players type them on a phone keypad. */
export const ARENA_PIN_DIGITS = 6;
/** Timers redraw this often; finer is invisible and only costs renders. */
export const GAME_TICK_MS = 200;
/** The time bar turns to a warning colour for the last seconds. */
export const GAME_HURRY_SECONDS = 10;
