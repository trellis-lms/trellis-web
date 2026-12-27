import type {
  AttemptQuestionType,
  AttemptResult,
  AttemptState,
  HandInKind,
  LeaveKind,
} from "./examAttempts.types";

export const ATTEMPTS_API = {
  START: "/api/me/assignments/:roundId/attempts",
  /** The signed-in student's own attempts. */
  MINE: "/api/me/attempts",
} as const;

/** Under the address where a taker's attempts live: a student's own, or a guest's behind a link. */
export const ATTEMPT_PATHS = {
  ATTEMPT: "/:attemptId",
  ANSWERS: "/:attemptId/answers",
  HAND_IN: "/:attemptId/hand-in",
  LEAVES: "/:attemptId/leaves",
  RESULT: "/:attemptId/result",
} as const;

export const ATTEMPT_STATES = {
  RUNNING: "RUNNING",
  HANDED_IN: "HANDED_IN",
} as const satisfies Record<string, AttemptState>;

/** Released means at least one part of the result is open to the student. */
export const RESULT_STATUS = {
  WAITING: "WAITING",
  RELEASED: "RELEASED",
} as const satisfies Record<string, AttemptResult["status"]>;

export const HAND_IN_KINDS = {
  STUDENT: "STUDENT",
  CLOCK: "CLOCK",
  LEAVE_LIMIT: "LEAVE_LIMIT",
  TEACHER_CLOSED: "TEACHER_CLOSED",
} as const satisfies Record<string, HandInKind>;

export const LEAVE_KINDS = {
  LEFT: "LEFT",
  FULL_SCREEN_LEFT: "FULL_SCREEN_LEFT",
} as const satisfies Record<string, LeaveKind>;

export const ATTEMPT_QUESTION_TYPES = {
  SINGLE_CHOICE: "SINGLE_CHOICE",
  MULTIPLE_CHOICE: "MULTIPLE_CHOICE",
  TRUE_FALSE: "TRUE_FALSE",
  TRUE_FALSE_GROUP: "TRUE_FALSE_GROUP",
  SHORT_ANSWER: "SHORT_ANSWER",
  PAIR: "PAIR",
  ORDERING: "ORDERING",
  ESSAY: "ESSAY",
} as const satisfies Record<AttemptQuestionType, AttemptQuestionType>;

/** The server takes 1..50 answers or leaves in one request. */
export const ATTEMPT_BATCH_MAX = 50;
/** `clientEventId` is at most 64 characters; a UUID is 36. */
export const LEAVE_EVENT_ID_MAX = 64;

/** How long after the last change the answers are saved by themselves (text: after typing stops). */
export const AUTOSAVE_DELAY_MS = 1_000;
/** A save or a leave that did not get through is tried again after this long. */
export const RETRY_DELAY_MS = 5_000;

/**
 * At the deadline the page hands the paper in. If that does not get through, the server does it
 * (kind `CLOCK`) once its 30 s grace has passed; until then the page asks again this often.
 */
export const CLOCK_HAND_IN_POLL_MS = 5_000;

/** An open paper reads itself again this often, so a hand-in by the teacher's close shows without a write. */
export const ATTEMPT_WATCH_MS = 60_000;

export const ATTEMPT_ERROR_CODES = {
  NOT_FOUND: "ATTEMPT_NOT_FOUND",
  NOT_ALLOWED: "ATTEMPT_NOT_ALLOWED",
  LIMIT_REACHED: "ATTEMPT_LIMIT_REACHED",
  WINDOW_OVER: "ATTEMPT_WINDOW_OVER",
  BLOCKED: "ATTEMPT_BLOCKED",
  OVER: "ATTEMPT_OVER",
  INVALID: "ATTEMPT_INVALID",
  ROUND_STATE: "EXAM_ROUND_STATE",
  /** This paper is open on another device or sign-in. */
  DEVICE_MISMATCH: "EXAM_ATTEMPT_DEVICE_MISMATCH",
  /** Another person's timed exam is running in this browser. */
  DEVICE_IN_USE: "EXAM_DEVICE_IN_USE",
} as const;

/** Every code of the attempt endpoints has its own sentence; the server's text is never shown. */
export const ATTEMPT_ERROR_MESSAGES = {
  ATTEMPT_NOT_FOUND: "examRounds.attempt.errors.notFound",
  ATTEMPT_NOT_ALLOWED: "examRounds.attempt.errors.notAllowed",
  ATTEMPT_LIMIT_REACHED: "examRounds.attempt.errors.limitReached",
  ATTEMPT_WINDOW_OVER: "examRounds.attempt.errors.windowOver",
  ATTEMPT_BLOCKED: "examRounds.attempt.errors.blocked",
  ATTEMPT_OVER: "examRounds.attempt.errors.over",
  ATTEMPT_INVALID: "examRounds.attempt.errors.invalid",
  EXAM_ROUND_STATE: "examRounds.attempt.errors.roundState",
  EXAM_ROUND_NOT_FOUND: "examRounds.attempt.errors.roundNotFound",
  EXAM_ATTEMPT_DEVICE_MISMATCH: "examRounds.attempt.errors.deviceMismatch",
  EXAM_DEVICE_IN_USE: "examRounds.attempt.errors.deviceInUse",
} as const;

/** Codes after which the paper takes no more writes: the page reads the attempt again. */
export const ATTEMPT_CLOSED_CODES: readonly string[] = [
  ATTEMPT_ERROR_CODES.OVER,
  ATTEMPT_ERROR_CODES.NOT_FOUND,
  ATTEMPT_ERROR_CODES.ROUND_STATE,
];

/**
 * Refusals about where the paper is being written from. Nothing is wrong with the paper: it stays
 * on the page, and the same request goes through once the conflict is gone.
 */
export const DEVICE_CONFLICT_CODES = [
  ATTEMPT_ERROR_CODES.DEVICE_MISMATCH,
  ATTEMPT_ERROR_CODES.DEVICE_IN_USE,
] as const;
export type DeviceConflictCode = (typeof DEVICE_CONFLICT_CODES)[number];
