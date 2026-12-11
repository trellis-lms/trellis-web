export const PREP_ACTIONS = {
  SAVE: "prepSave",
  REPLAN: "prepReplan",
  ARCHIVE: "prepArchive",
  START: "prepStart",
  PAUSE: "prepPause",
  CHECK: "prepCheck",
  FINISH: "prepFinish",
  MOCK: "prepMock",
  RETRY: "prepRetry",
  NOTE: "prepNote",
  CLEAR: "prepClear",
  QUOTAS: "prepQuotas",
} as const;
export const PREP_SOURCES = { BANK: "bank", PACK: "pack" } as const;
export const PREP_TASK_KINDS = { NEW: "newItems", REVIEW: "dueReview", MOCK: "mockExam" } as const;
export const PREP_TASK_STATES = {
  PENDING: "pending",
  ACTIVE: "active",
  PAUSED: "paused",
  DONE: "done",
} as const;
export const PREP_PURPOSES = {
  MASTERY: "mastery",
  TIMED: "timed",
  TASK: "task",
  MOCK: "mock",
  RETRY: "retry",
  DELAYED: "delayed",
  ALTERNATE: "alternate",
} as const;
export const PREP_COVERAGE = {
  UNATTEMPTED: "unattempted",
  REVIEW: "needsReview",
  PRACTICED: "practiced",
  DELAYED: "delayedPassed",
} as const;
export const PREP_REASONS = {
  DUE: "due",
  WRONG: "wrong",
  UNCERTAIN: "uncertain",
  NEW: "diagnostic",
  DELAYED: "delayed",
} as const;
export const PREP_ERRORS = {
  ACCESS: "prepAccess",
  STALE: "prepStale",
  REQUIRED: "prepRequired",
  DATE: "prepDate",
  TIMEZONE: "prepTimezone",
  AMBIGUOUS: "prepAmbiguous",
  SOURCE: "prepSource",
  STATE: "prepState",
  INCOMPLETE: "prepIncomplete",
  COUNT: "prepCount",
  EARLY: "prepEarly",
  RIGHTS: "prepRights",
  CONFLICT: "prepConflict",
} as const;
export const PREP_LIMITS = {
  DAYS: 366,
  ITEMS: 500,
  MINUTE_MS: 60000,
  DAY_MS: 86400000,
  SECOND_MS: 1000,
  DAY_MINUTES: 1440,
  DELAY_HOURS: 24,
  REVIEW_MINUTES: 10,
  TITLE: 160,
  NOTE: 4000,
  TAGS: 20,
  QUOTA: 50,
  DEFAULT_MINUTES: 45,
  DEFAULT_RESERVE: 30,
  DEFAULT_ESTIMATE: 1,
} as const;
export const PREP_IDS = {
  GOAL: "exam-goal-",
  TASK: "prep-task-",
  SESSION: "personal-practice-",
  REQUEST: "prep-command-",
  FAMILY: "question-family-",
} as const;
export const DEFAULT_PREP_QUOTAS = { due: 5, wrong: 5, uncertain: 5, diagnostic: 5, delayed: 5 } as const;
export const PREP_DEFAULT_ZONE = "Asia/Ho_Chi_Minh";
export const PRACTICE_CONFIDENCE = { GUESSING: "guessing", UNSURE: "unsure", CERTAIN: "certain" } as const;
export const MISTAKE_STATES = {
  UNRESOLVED: "unresolved",
  REVIEWED: "reviewed",
  RECOVERED: "recovered",
} as const;
