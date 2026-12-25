import type { LiveAnswerState, LivePhase, LiveQuestionKind } from "./liveChallenge.constants";

export type LiveSettings = {
  secondsPerQuestion: number;
  isSpeedScored: boolean;
  /** Off, a player sees only their own points and place, never a classmate's. */
  isBoardShown: boolean;
};

export type LiveOption = { id: string; text: string };

export type LiveQuestion = {
  kind: LiveQuestionKind;
  prompt: string;
  /** Empty until the question opens. */
  options: readonly LiveOption[];
  /** Browser-clock milliseconds. */
  opensAt: number;
  closesAt: number;
};

/** Sent only once a question has closed. */
export type LiveReveal = { correct: readonly string[]; counts: Readonly<Record<string, number>> };

export type LiveBoardRow = {
  id: string;
  name: string;
  /** Equal points share a rank and the next one is skipped: 1, 1, 3. */
  rank: number;
  points: number;
  /** Points won on the last question. */
  gained: number;
  /** The place before the last question; null when there was none. */
  previousRank: number | null;
};

/** A player's own line; without a place when the teacher took them out of the game. */
export type LiveOwnRow = Omit<LiveBoardRow, "rank"> & { rank: number | null };

type LiveRoomBase = {
  id: string;
  classId: string;
  className: string;
  examTitle: string;
  teacherName: string;
  settings: LiveSettings;
  phase: LivePhase;
  /** 0-based; -1 before the first question. */
  position: number;
  questionCount: number;
  playerCount: number;
  question: LiveQuestion | null;
  reveal: LiveReveal | null;
  /** The question was lost to a restart of the server, so it counts for nobody. */
  isVoided: boolean;
  /** When the answers were shown, while they are. */
  revealedAt: number | null;
  /** When the game moves on by itself; null while it is held or not at that point. */
  nextAt: number | null;
  /** The teacher has stopped the game from moving on by itself. */
  isPaused: boolean;
};

export type LivePlayerSummary = { id: string; name: string; isConnected: boolean; hasAnswered: boolean };

export type LiveQuestionReport = {
  position: number;
  prompt: string;
  right: number;
  wrong: number;
  unanswered: number;
};
export type LivePlayerReport = LiveBoardRow & { answers: readonly LiveAnswerState[]; right: number };

/** The room as its teacher sees it, on the control page and on the projector. */
export type LiveHostRoom = LiveRoomBase & {
  skippedCount: number;
  players: readonly LivePlayerSummary[];
  answeredCount: number;
  board: readonly LiveBoardRow[];
  /** Only after the end. */
  report: { players: readonly LivePlayerReport[]; questions: readonly LiveQuestionReport[] } | null;
};

export type LiveSharedBoard = {
  rows: readonly LiveBoardRow[];
  /** Players who share the last listed rank but do not fit. */
  tiedBeyond: number;
};

/** The room as one player sees it: never who else answered, and no right answer before the close. */
export type LivePlayerRoom = LiveRoomBase & {
  me: LiveOwnRow | null;
  isRemoved: boolean;
  /** The player's final choice for this question. */
  answer: readonly string[] | null;
  /** The server has it; before that it is only on its way. */
  isAnswerStored: boolean;
  /** It reached the server after the close. */
  isAnswerLate: boolean;
  outcome: LiveAnswerState | null;
  /** Null when the teacher keeps the board off the players' screens. */
  board: LiveSharedBoard | null;
  answers: readonly { position: number; prompt: string; state: LiveAnswerState }[] | null;
};

export type LiveRoomListItem = {
  id: string;
  examTitle: string;
  createdAt: string;
  playerCount: number;
  phase: LivePhase;
};

/** Every command names the step it was given on, so a late or doubled click changes nothing. */
export type LiveStep = { phase: LivePhase; position: number };
export type LiveHostActions = {
  start: (at: LiveStep) => void;
  closeQuestion: (at: LiveStep) => void;
  next: (at: LiveStep) => void;
  setPaused: (isPaused: boolean) => void;
  finish: () => void;
  cancel: () => void;
  removePlayer: (playerId: string) => void;
};
export type LivePlayerActions = { answer: (position: number, choices: readonly string[]) => void };
