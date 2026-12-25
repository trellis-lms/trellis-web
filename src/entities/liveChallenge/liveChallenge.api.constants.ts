import {
  LIVE_PHASES as P,
  LIVE_QUESTION_KINDS as K,
  type LivePhase,
  type LiveQuestionKind,
} from "./liveChallenge.constants";

export const LIVE_CHALLENGES_API = {
  CHALLENGES: "/api/live-challenges",
  CHALLENGE: "/api/live-challenges/:id",
  TICKETS: "/api/live-challenges/:id/tickets",
  MINE: "/api/me/live-challenges",
  MY_CHALLENGE: "/api/me/live-challenges/:id",
} as const;

export const LIVE_CHALLENGE_PAGE_SIZE = 50;

export const LIVE_ERROR_CODES = {
  EXAM_IN_USE: "LIVE_CHALLENGE_EXAM_IN_USE",
  FULL: "LIVE_CHALLENGE_FULL",
  OVER: "LIVE_CHALLENGE_OVER",
} as const;

/** Backend codes that have their own sentence; everything else maps by status. */
export const LIVE_ERROR_MESSAGES = {
  LIVE_CHALLENGE_NOT_FOUND: "liveChallenge.notice.missingBody",
  LIVE_CHALLENGE_NO_QUESTION: "liveChallenge.create.none",
  LIVE_CHALLENGE_CLASS_BUSY: "liveChallenge.errors.classBusy",
  LIVE_CHALLENGE_EXAM_IN_USE: "liveChallenge.create.inUse",
  LIVE_CHALLENGE_UNAVAILABLE: "liveChallenge.errors.unavailable",
  LIVE_CHALLENGE_OVER: "liveChallenge.errors.over",
} as const;

/** Sent along with the ticket; the server answers with this one. */
export const LIVE_SUBPROTOCOL = "trellis.live.v1";

export const LIVE_CLOSE_CODES = { RESTART: 1012, REPLACED: 4001, REMOVED: 4002, ROOM_OVER: 4004 } as const;

export const LIVE_IN = {
  SNAPSHOT: "room.snapshot",
  LOBBY: "lobby.changed",
  PREPARE: "question.prepare",
  OPEN: "question.open",
  CLOSING: "question.closing",
  CLOSED: "question.closed",
  ACCEPTED: "answer.accepted",
  REFUSED: "answer.refused",
  PROGRESS: "question.progress",
  PAUSED: "room.paused",
  FINISHED: "room.finished",
  PONG: "pong",
  REMOVED: "removed",
  ERROR: "error",
} as const;

export const LIVE_OUT = {
  ANSWER: "answer",
  PING: "ping",
  START: "host.start",
  NEXT: "host.next",
  CLOSE_QUESTION: "host.close_question",
  PAUSE: "host.pause",
  RESUME: "host.resume",
  FINISH: "host.finish",
  REMOVE_PLAYER: "host.remove_player",
} as const;

export const LIVE_REFUSALS = { NOT_STORED: "NOT_STORED", TOO_LATE: "TOO_LATE" } as const;
export const LIVE_REMOVALS = { ROOM_FULL: "ROOM_FULL" } as const;

/** The backend's words for a phase, as the screens name it. */
export const WIRE_PHASES = {
  LOBBY: P.LOBBY,
  PREPARE: P.PREPARE,
  OPEN: P.OPEN,
  CLOSING: P.CLOSING,
  REVEAL: P.REVEAL,
  FINISHED: P.FINISHED,
  CANCELLED: P.CANCELLED,
} as const satisfies Record<string, LivePhase>;
export type WirePhase = keyof typeof WIRE_PHASES;

/** The room asks only these; the rest of the backend's types never reach it. */
export const WIRE_KINDS: Readonly<Record<string, LiveQuestionKind>> = {
  SINGLE_CHOICE: K.SINGLE,
  MULTIPLE_CHOICE: K.MULTIPLE,
  TRUE_FALSE: K.TRUE_FALSE,
};

export const LIVE_LINK_TIMING = {
  PING_MS: 10_000,
  /** Nothing at all heard for this long: the connection is dead, whatever the browser says. */
  SILENT_MS: 25_000,
  /** A page that comes back asks at once and gives the old connection this long to answer. */
  WAKE_MS: 3_000,
  /** The first try waits a random moment up to this, so a whole class does not return at once. */
  RETRY_FIRST_MS: 1_000,
  RETRY_MAX_MS: 5_000,
  RESEND_MS: 1_000,
} as const;
