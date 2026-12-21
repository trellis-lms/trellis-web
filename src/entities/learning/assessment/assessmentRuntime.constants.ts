export const ATTEMPT_STATES = {
  ACTIVE: "inProgress",
  SUBMITTED: "submitted",
  EXPIRED: "expired",
  INVALIDATED: "invalidated",
} as const;
export const RUNTIME_ACTIONS = {
  START: "start",
  RESUME: "resume",
  SAVE: "save",
  SUBMIT: "submit",
  EXPIRE: "expire",
  RECORD_LEAVE: "recordLeave",
} as const;
export const RUNTIME_ERRORS = {
  ACCESS: "runtimeAccess",
  CONFLICT: "runtimeConflict",
  EXPIRED: "runtimeExpired",
  STATE: "runtimeState",
  ANSWERS: "runtimeAnswers",
  LIMIT: "runtimeLimit",
} as const;
export const RUNTIME_LIMITS = { RESPONSE: 20000, MINUTE_MS: 60000 } as const;
export const SESSION_LATE_POLICIES = { REJECT: "reject", UNTIL_CLOSE: "untilClose" } as const;
export const SESSION_ASSISTANCE = { DISABLED: "disabled", PRACTICE: "practiceHints" } as const;
/** How a paper reached the teacher: by the student, by the clock, or by the leave limit of the round. */
export const SUBMIT_KINDS = { MANUAL: "manual", TIME_UP: "time-up", LEAVE_LIMIT: "leave-limit" } as const;
/**
 * A hand-in the taker's clock sent when time ran out reaches the store a moment after the deadline
 * (the tick, the network). It is still taken, timed at the deadline, so the answers are not lost.
 */
export const TIME_UP_GRACE_MS = 30_000;
/** The signal that started a leave; one leave can carry several signals, the strongest names it. */
export const INTEGRITY_KINDS = {
  TAB_HIDDEN: "tab-hidden",
  WINDOW_BLUR: "window-blur",
  FULLSCREEN_EXIT: "fullscreen-exit",
} as const;
/**
 * The sample range reserved for documentation (RFC 5737). In the real product the backend reads the
 * address from the request and the teacher sees it masked; the client never sets it.
 */
export const MOCK_NETWORK = { PREFIX: "203.0.113.", MASK: "xxx", HOSTS: 254 } as const;
