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
