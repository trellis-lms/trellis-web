export const SESSION_STATES = {
  DRAFT: "draft",
  SCHEDULED: "scheduled",
  OPEN: "open",
  CLOSED: "closed",
  CANCELLED: "cancelled",
  ARCHIVED: "archived",
} as const;
export const SESSION_MODES = { EXAM: "exam", PRACTICE: "practice", HOMEWORK: "homework" } as const;
export const SESSION_AUDIENCES = { ALL: "all", COHORTS: "cohorts", INDIVIDUALS: "individuals" } as const;
export const SESSION_DISCLOSURES = {
  NEVER: "never",
  FINAL: "final",
  CLOSED: "closed",
  THRESHOLD: "threshold",
} as const;
export const SESSION_CHANNELS = ["score", "responses", "answers", "explanations"] as const;
export const SESSION_ACTIONS = {
  GRADE: "sessionGradeAdjusted",
  CREATE: "sessionCreated",
  SAVE: "sessionSaved",
  SCHEDULE: "sessionScheduled",
  OPEN: "sessionOpened",
  CLOSE: "sessionClosed",
  CANCEL: "sessionCancelled",
  ARCHIVE: "sessionArchived",
  RESTRICT: "sessionRestricted",
  RESTORE: "sessionRestored",
  ALIAS: "sessionAliasChanged",
  RELEASE: "sessionReleased",
  INVALIDATE: "sessionInvalidated",
  OFFLINE: "sessionOfflineApplied",
} as const;
export const SESSION_ERRORS = {
  STATE: "sessionState",
  PREFLIGHT: "sessionPreflight",
  LOCKED: "sessionLocked",
  ELIGIBILITY: "sessionEligibility",
  SELECTION: "sessionSelection",
  RESULT: "sessionResult",
  PACKAGE: "sessionPackage",
  UNFINISHED: "sessionUnfinished",
} as const;
export const SESSION_LIMITS = { DURATION: 480, ATTEMPTS: 20, TITLE: 160, ALIAS: 40 } as const;
export const PARTICIPATION = {
  EXPIRED: "expired",
  NOT_STARTED: "notStarted",
  IN_PROGRESS: "inProgress",
  SUBMITTED: "submitted",
  PENDING: "pending",
  READY: "ready",
  RELEASED: "released",
  RESTRICTED: "restricted",
  ABSENT: "absent",
  INVALIDATED: "invalidated",
} as const;
export const SESSION_SECTIONS = ["overview", "settings", "results", "offline", "insights"] as const;
export const SESSION_OFFLINE_PACKAGES = {
  COMPLETE: "offline-writing-complete",
  MISSING: "offline-writing-missing",
  UNSUPPORTED: "offline-writing-unsupported",
  AMBIGUOUS: "offline-writing-ambiguous",
  LOW_CONFIDENCE: "offline-writing-low-confidence",
} as const;
export const SESSION_TIMEZONE = "UTC";
export const SESSION_FILTER_ALL = "all";

export const SESSION_FIELDS = {
  DUE: "dueAt",
  LATE: "lateSubmission",
  NAME: "name",
  MODE: "mode",
  PURPOSE: "purpose",
  HEADER: "paperHeader",
  OPENS: "opensAt",
  CLOSES: "closesAt",
  DURATION: "durationMinutes",
  ATTEMPTS: "maxAttempts",
  AUDIENCE_IDS: "audienceIds",
  INSTRUCTIONS: "instructions",
  NOTICE: "notice",
} as const;
export const SESSION_SORT = { ASC: "ascending", DESC: "descending" } as const;
export const NEW_SESSION_ID = "new-session";

export const SESSION_PANELS = {
  OVERVIEW: "overview",
  SETTINGS: "settings",
  RESULTS: "results",
  OFFLINE: "offline",
  INSIGHTS: "insights",
} as const;

export const OFFLINE_MAPPING = {
  MISSING_PAGE: "missingPage",
  UNSUPPORTED: "unsupported",
  RECEIPT: "receipt",
  VERSION: "versionMismatch",
  UNMATCHED: "unmatched",
  AMBIGUOUS: "ambiguous",
  DUPLICATE: "duplicate",
  READY: "ready",
  LOW_CONFIDENCE: "lowConfidence",
} as const;
export const SESSION_DEFAULTS = { DURATION: 30, ATTEMPTS: 1, THRESHOLD: 0 } as const;
export const SESSION_CHECKS = {
  SOURCE: "source",
  NAME: "name",
  AUDIENCE: "audience",
  WINDOW: "window",
  LIMITS: "limits",
  DISCLOSURE: "disclosure",
  RESOURCES: "resources",
} as const;

export const SESSION_OPERATOR = "Noor Ali";
