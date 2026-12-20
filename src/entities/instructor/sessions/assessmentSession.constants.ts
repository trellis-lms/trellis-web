import { APP_TIME_ZONE } from "@/shared/constants/time";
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
  LINK_ON: "sessionLinkOn",
  LINK_OFF: "sessionLinkOff",
  LINK_REPLACE: "sessionLinkReplaced",
} as const;
/** Link commands change who may enter, not anyone's work, so they need no reason and keep the revision. */
export const SESSION_LINK_ACTIONS: ReadonlySet<string> = new Set([
  SESSION_ACTIONS.LINK_ON,
  SESSION_ACTIONS.LINK_OFF,
  SESSION_ACTIONS.LINK_REPLACE,
]);
/** How a person got onto a round besides the class roster: a guest has no account. */
export const SESSION_PARTICIPANT_VIA = { LINK: "link", GUEST: "guest" } as const;
export const SESSION_ERRORS = {
  STATE: "sessionState",
  PREFLIGHT: "sessionPreflight",
  LOCKED: "sessionLocked",
  ELIGIBILITY: "sessionEligibility",
  SELECTION: "sessionSelection",
  RESULT: "sessionResult",
  UNFINISHED: "sessionUnfinished",
} as const;
export const SESSION_LIMITS = {
  DURATION: 480,
  ATTEMPTS: 20,
  TITLE: 160,
  ALIAS: 40,
  LEAVES: 10,
} as const;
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
export const SESSION_SECTIONS = ["overview", "settings", "results", "insights"] as const;
/** The zone the round's times are meant in; the instants themselves are stored in UTC. */
export const SESSION_TIMEZONE = APP_TIME_ZONE;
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
  DELIVERY: "delivery",
  FULL_SCREEN: "requireFullScreen",
  AUTO_SUBMIT: "autoSubmitAfterLeaves",
} as const;
export const SESSION_SORT = { ASC: "ascending", DESC: "descending" } as const;
export const NEW_SESSION_ID = "new-session";

export const SESSION_PANELS = {
  OVERVIEW: "overview",
  SETTINGS: "settings",
  RESULTS: "results",
  INSIGHTS: "insights",
} as const;

export const SESSION_DEFAULTS = { DURATION: 30, ATTEMPTS: 1, THRESHOLD: 0, LEAVES: 3 } as const;
export const SESSION_CHECKS = {
  SOURCE: "source",
  NAME: "name",
  AUDIENCE: "audience",
  WINDOW: "window",
  LIMITS: "limits",
  DISCLOSURE: "disclosure",
  RESOURCES: "resources",
  DELIVERY: "delivery",
} as const;

export const SESSION_OPERATOR = "Noor Ali";

export const SESSION_PROCTORING = { OFF: "off", SCREEN_EXIT: "screenExit" } as const;
export const SESSION_GROUP_ORDER = { KEEP: "keep", ALL: "all", BY_SET: "bySet" } as const;
export const SESSION_KEYBOARDS = { BASIC: "basic", MATH: "math", RICH_TEXT: "richText" } as const;
export const SESSION_IDENTITY_FIELDS = {
  STUDENT_CODE: "studentCode",
  CLASS_NAME: "className",
  BIRTH_DATE: "birthDate",
  PHONE: "phone",
} as const;
export const SESSION_PASSWORD_MAX = 40;
/** Settings sections, in page order; each is an anchor the table of contents scrolls to. */
export const SESSION_SETTINGS_SECTIONS = [
  "mode",
  "general",
  "security",
  "shuffle",
  "input",
  "disclosure",
  "other",
] as const;
export const SESSION_DELIVERY_FIELDS = {
  COMPUTER_LAB: "computerLab",
  PASSWORD: "password",
  PROCTORING: "proctoring",
  IDENTITY_FIELDS: "identityFields",
  APP_ONLY: "appOnly",
  SHUFFLE_QUESTIONS: "shuffleQuestions",
  GROUP_ORDER: "groupOrder",
  HIDE_GROUP_TITLES: "hideGroupTitles",
  RESTART_NUMBERING: "restartNumbering",
  KEYBOARDS: "keyboards",
  HIDE_ATTEMPT_COUNT: "hideAttemptCount",
} as const;
