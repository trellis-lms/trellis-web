import type {
  PaperStatus,
  AssignmentGroup,
  AssignmentStatus,
  ReleaseChannel,
  ReleaseRule,
  RoundAudience,
  RoundLatePolicy,
  RoundMode,
  RoundParticipant,
  RoundState,
} from "./examRounds.types";

export const ROUNDS_API = {
  ROUNDS: "/api/exam-rounds",
  ROUND: "/api/exam-rounds/:id",
  OPEN: "/api/exam-rounds/:id/open",
  CLOSE: "/api/exam-rounds/:id/close",
  CANCEL: "/api/exam-rounds/:id/cancel",
  ARCHIVE: "/api/exam-rounds/:id/archive",
  PARTICIPANTS: "/api/exam-rounds/:id/participants",
  PARTICIPANT_COUNTS: "/api/exam-rounds/:id/participants/counts",
  RESTRICT: "/api/exam-rounds/:id/participants/restrict",
  RESTORE: "/api/exam-rounds/:id/participants/restore",
  ALIAS: "/api/exam-rounds/:id/participants/:studentId/alias",
  GUEST_ALIAS: "/api/exam-rounds/:id/guests/:guestId/alias",
  GUEST_DETAILS: "/api/exam-rounds/:id/guests/:guestId/details",
  INVALIDATE: "/api/exam-rounds/:id/participants/invalidate",
  RELEASES: "/api/exam-rounds/:id/releases",
  REMINDERS: "/api/exam-rounds/:id/reminders",
  MY_ASSIGNMENTS: "/api/me/assignments",
  MY_ASSIGNMENT_COUNTS: "/api/me/assignments/counts",
  MY_RESULTS: "/api/me/results",
  MY_RESULT_COUNTS: "/api/me/results/counts",
  MY_ASSIGNMENT: "/api/me/assignments/:roundId",
} as const;

export const ROUND_STATES = {
  DRAFT: "DRAFT",
  SCHEDULED: "SCHEDULED",
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  CANCELLED: "CANCELLED",
  ARCHIVED: "ARCHIVED",
} as const satisfies Record<string, RoundState>;

export const ROUND_MODES = {
  EXAM: "EXAM",
  PRACTICE: "PRACTICE",
  HOMEWORK: "HOMEWORK",
} as const satisfies Record<string, RoundMode>;

export const ROUND_AUDIENCES = {
  CLASSES: "CLASSES",
  STUDENTS: "STUDENTS",
  /** Nobody by class or name: only who has the round's public link. */
  LINK: "LINK",
} as const satisfies Record<string, RoundAudience>;

export const LATE_POLICIES = {
  REJECT: "REJECT",
  UNTIL_CLOSE: "UNTIL_CLOSE",
} as const satisfies Record<string, RoundLatePolicy>;

export const RELEASE_RULES = {
  NEVER: "NEVER",
  FINAL: "FINAL",
  CLOSED: "CLOSED",
  THRESHOLD: "THRESHOLD",
} as const satisfies Record<string, ReleaseRule>;

export const RELEASE_CHANNELS = [
  "score",
  "marks",
  "responses",
  "answers",
  "explanations",
] as const satisfies readonly ReleaseChannel[];

/** How a person came to the round: their class or the teacher's list, or its public link. */
export const PARTICIPANT_ENTRIES = {
  AUDIENCE: "AUDIENCE",
  LINK: "LINK",
} as const satisfies Record<string, RoundParticipant["entry"]>;

export const PARTICIPANT_STATUS = {
  NOT_STARTED: "NOT_STARTED",
  IN_PROGRESS: "IN_PROGRESS",
  HANDED_IN: "HANDED_IN",
  ABSENT: "ABSENT",
  RESTRICTED: "RESTRICTED",
} as const;

export const ASSIGNMENT_STATUS = {
  UPCOMING: "UPCOMING",
  TO_DO: "TO_DO",
  IN_PROGRESS: "IN_PROGRESS",
  HANDED_IN: "HANDED_IN",
  MISSED: "MISSED",
} as const satisfies Record<string, AssignmentStatus>;

export const ASSIGNMENT_KINDS = { EXAM: "EXAM", VIDEO: "VIDEO" } as const;

export const STATE_BADGES = {
  DRAFT: "neutral",
  SCHEDULED: "info",
  OPEN: "success",
  CLOSED: "warning",
  CANCELLED: "error",
  ARCHIVED: "neutral",
} as const satisfies Record<RoundState, string>;

export const ASSIGNMENT_BADGES = {
  UPCOMING: "neutral",
  TO_DO: "info",
  IN_PROGRESS: "info",
  HANDED_IN: "success",
  MISSED: "warning",
} as const satisfies Record<AssignmentStatus, string>;

export const PARTICIPANT_BADGES = {
  NOT_STARTED: "neutral",
  IN_PROGRESS: "info",
  HANDED_IN: "success",
  ABSENT: "warning",
  RESTRICTED: "error",
} as const;

/** Where a handed-in paper stands for the teacher. */
export const PAPER_STATUS = {
  TO_MARK: "TO_MARK",
  READY: "READY",
  RELEASED: "RELEASED",
  /** Scored again after its release; the student still sees the earlier score. */
  CHANGED: "CHANGED",
} as const satisfies Record<string, PaperStatus>;

/** Marked and not with the student yet: a first release, or a score that changed since. */
export const RELEASABLE = [PAPER_STATUS.READY, PAPER_STATUS.CHANGED] as const;

export const PAPER_BADGES = {
  TO_MARK: "warning",
  READY: "info",
  RELEASED: "success",
  CHANGED: "warning",
} as const satisfies Record<PaperStatus, string>;

/** The backend's limits (`RoundSettingsValidator` and the participant use cases). */
export const ROUND_LIMITS = {
  NAME: 160,
  PAPER_HEADER: 200,
  DURATION: 480,
  ATTEMPTS: 20,
  LEAVES: 10,
  ALIAS: 40,
  REASON: 500,
  REMINDER: 500,
  FEEDBACK: 2000,
  /** Papers in one release. */
} as const;

const releaseAll = (rule: ReleaseRule): Record<ReleaseChannel, ReleaseRule> => ({
  score: "FINAL",
  marks: rule,
  responses: rule,
  answers: rule,
  explanations: rule,
});

/** What the web fills in when a mode is chosen; the server only checks the ranges. */
export const MODE_PRESETS = {
  // An exam shows how each question went at hand-in; the key waits until nobody can still be writing.
  EXAM: {
    durationMinutes: 30,
    maxAttempts: 1,
    release: { ...releaseAll("CLOSED"), marks: "FINAL", responses: "FINAL" },
    releaseAtHandIn: true,
  },
  PRACTICE: {
    durationMinutes: null,
    maxAttempts: null,
    release: releaseAll("FINAL"),
    releaseAtHandIn: true,
  },
  HOMEWORK: { durationMinutes: null, maxAttempts: 1, release: releaseAll("FINAL"), releaseAtHandIn: false },
} as const satisfies Record<
  RoundMode,
  {
    durationMinutes: number | null;
    maxAttempts: number | null;
    release: Record<ReleaseChannel, ReleaseRule>;
    releaseAtHandIn: boolean;
  }
>;

export const DEFAULT_LEAVE_LIMIT = 3;
export const ROUND_PAGE_SIZE = 20;
export const PARTICIPANT_PAGE_SIZE = 20;
export const ASSIGNMENT_PAGE_SIZE = 20;

/** The parts of a student's to-do list, in the order the board shows them. */
export const ASSIGNMENT_GROUPS = {
  TO_DO: "TO_DO",
  AGAIN: "AGAIN",
  UPCOMING: "UPCOMING",
  DONE: "DONE",
} as const satisfies Record<string, AssignmentGroup>;
/** The most the server gives in one page; a dialog that lists people reads this many at a time. */
export const PARTICIPANT_PAGE_MAX = 100;

export const ROUND_ERROR_CODES = {
  ATTEMPTS_RUNNING: "EXAM_ROUND_ATTEMPTS_RUNNING",
  LOCKED: "EXAM_ROUND_LOCKED",
  VERSION_MISMATCH: "ASSESSMENT_VERSION_MISMATCH",
  INVALID: "EXAM_ROUND_INVALID",
  REASON_REQUIRED: "EXAM_ROUND_REASON_REQUIRED",
  ATTEMPT_NOT_BOUND: "EXAM_ATTEMPT_NOT_BOUND",
} as const;

/** Every code of the round endpoints has its own sentence; the server's text is never shown. */
export const ROUND_ERROR_MESSAGES = {
  EXAM_ROUND_NOT_FOUND: "examRounds.errors.notFound",
  EXAM_ROUND_STATE: "examRounds.errors.state",
  EXAM_ROUND_ATTEMPTS_RUNNING: "examRounds.errors.attemptsRunning",
  EXAM_ROUND_IN_USE: "examRounds.errors.inUse",
  EXAM_ROUND_LOCKED: "examRounds.errors.locked",
  EXAM_ROUND_CLASS_ARCHIVED: "examRounds.errors.classArchived",
  EXAM_ROUND_CLASS_NOT_FOUND: "examRounds.errors.classNotFound",
  EXAM_ROUND_PARTICIPANT_NOT_FOUND: "examRounds.errors.participantNotFound",
  EXAM_ROUND_PARTICIPANT_STATE: "examRounds.errors.participantState",
  EXAM_GUEST_ATTEMPT_RUNNING: "examRounds.errors.guestAttemptRunning",
  EXAM_GUEST_DETAILS_CLEARED: "examRounds.errors.guestDetailsCleared",
  ASSESSMENT_VERSION_MISMATCH: "examRounds.errors.versionMismatch",
  CONCURRENT_MODIFICATION: "examRounds.errors.versionMismatch",
  EXAM_ROUND_INVALID: "examRounds.errors.invalid",
  EXAM_ROUND_NO_STUDENTS: "examRounds.errors.noStudents",
  EXAM_ROUND_NO_AUDIENCE: "examRounds.errors.noAudience",
  EXAM_ROUND_STUDENT_UNKNOWN: "examRounds.errors.studentUnknown",
  EXAM_ROUND_REASON_REQUIRED: "examRounds.errors.reasonRequired",
  EXAM_ROUND_WINDOW_INVALID: "examRounds.errors.window",
  QUESTION_SET_NOT_FOUND: "examRounds.errors.examNotFound",
  ATTEMPT_NOT_FOUND: "examRounds.errors.paperNotFound",
  ATTEMPT_OVER: "examRounds.errors.paperOver",
  EXAM_ATTEMPT_NOT_BOUND: "examRounds.errors.paperNotBound",
  EXAM_GRADE_STALE: "examRounds.errors.gradeStale",
  EXAM_GRADE_INVALID: "examRounds.errors.gradeInvalid",
  EXAM_RELEASE_REFUSED: "examRounds.errors.releaseRefused",
  EXAM_ROUND_PAPERS_WAITING: "examRounds.errors.papersWaiting",
} as const;

/** Setting names the server reports in `violations` and `fields`, each with a label of ours. */
export const ROUND_FIELDS = [
  "name",
  "audience",
  "classIds",
  "studentIds",
  "mode",
  "opensAt",
  "closesAt",
  "dueAt",
  "latePolicy",
  "durationMinutes",
  "maxAttempts",
  "leaveLimit",
  "requireFullScreen",
  "threshold",
  "instructions",
  "notice",
  "paperHeader",
  "reason",
  "alias",
  "text",
] as const;
export type RoundField = (typeof ROUND_FIELDS)[number];

/** The settings the form marks by name. */
export const FORM_FIELDS = {
  NAME: "name",
  OPENS_AT: "opensAt",
  CLOSES_AT: "closesAt",
  DUE_AT: "dueAt",
  DURATION: "durationMinutes",
  ATTEMPTS: "maxAttempts",
  LEAVE_LIMIT: "leaveLimit",
  THRESHOLD: "threshold",
  PAPER_HEADER: "paperHeader",
} as const satisfies Record<string, RoundField>;

export const VIOLATION_CODES = [
  "REQUIRED",
  "TOO_LONG",
  "SINGLE_LINE",
  "NOT_ALLOWED",
  "COUNT",
  "DUPLICATE",
  "UNKNOWN_ID",
  "RANGE",
  "WINDOW",
] as const;
export type ViolationCode = (typeof VIOLATION_CODES)[number];
