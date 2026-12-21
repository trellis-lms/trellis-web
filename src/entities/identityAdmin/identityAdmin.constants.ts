export const ACCOUNT_STATES = {
  ACTIVE: "active",
  INVITED: "invited",
  SUSPENDED: "suspended",
} as const;

export const ROLE_IDS = {
  ADMIN: "platformAdmin",
  INSTRUCTOR: "instructor",
  AUDITOR: "auditor",
} as const;

export const SCOPE_IDS = {
  GLOBAL: "global",
  ACADEMY: "academy",
  LAB: "lab",
} as const;

export const CAPABILITIES = {
  PORTAL: "portalAccess",
  USERS_READ: "readUsers",
  USERS_WRITE: "manageUsers",
  ACCESS_READ: "readAccess",
  ACCESS_WRITE: "manageAccess",
  COURSE_CREATE: "createCourses",
  AUDIT_READ: "readAudit",
  OVERVIEW_READ: "readOverview",
  GOVERNANCE_READ: "readGovernance",
  GOVERNANCE_WRITE: "manageGovernance",
  PRIVACY_READ: "readPrivacy",
  SETTINGS_READ: "readSettings",
  SETTINGS_WRITE: "manageSettings",
  CAPTION_KEYS_WRITE: "manageCaptionKeys",
  ANNOUNCEMENTS_READ: "readAnnouncements",
  ANNOUNCEMENTS_WRITE: "manageAnnouncements",
  OPERATIONS_READ: "readOperations",
  OPERATIONS_REPLAY: "replayEvents",
  OPERATIONS_REBUILD: "rebuildProjections",
  DIAGNOSTICS_READ: "readDiagnostics",
  QUESTIONS_READ: "readQuestions",
  QUESTIONS_REVIEW: "reviewQuestions",
  QUESTION_ANSWERS: "readQuestionAnswers",
  DATASETS_READ: "readDatasets",
  DATASETS_WRITE: "manageDatasets",
  AI_READ: "readAi",
  AI_POLICY_WRITE: "manageAiPolicies",
  AI_BUDGET_WRITE: "manageAiBudgets",
  AI_RUN_WRITE: "manageAiRuns",
  AI_STOP: "pauseAiCalls",
} as const;

export const PERSONAS = {
  ADMIN: "admin",
  OPERATOR: "operator",
  AUDITOR: "auditor",
  SCOPED: "scoped",
  RECIPIENT: "recipient",
  NONE: "none",
  ANNOUNCER: "announcer",
  REPLAYER: "replayer",
  REBUILDER: "rebuilder",
  TECHNICAL: "technical",
  CONTENT_REVIEWER: "contentReviewer",
  DATA_STEWARD: "dataSteward",
  AI_OPERATOR: "aiOperator",
} as const;

export const COMMANDS = {
  INVITE: "invite",
  CREATE: "create",
  GRANT: "grant",
  REVOKE: "revoke",
  SUSPEND: "suspend",
  RESTORE: "restore",
  REVOKE_SESSION: "revokeSession",
} as const;

export const OUTCOMES = {
  SUCCESS: "success",
  ERROR: "error",
  CONFLICT: "conflict",
} as const;

export const CONNECTIONS = {
  ONLINE: "online",
  OFFLINE: "offline",
  EXPIRED: "expired",
} as const;

export const FILTER_ALL = "all";
export const ROW_ID_KEY = "id";
export const PREVIEW_PAGE_SIZE = 5;
export const PREVIEW_DELAY_MS = 450;
export const PREVIEW_NOW = "2026-12-01T09:00:00Z";
export const PREVIEW_EXPIRY = "2026-12-31T23:59:59Z";
export const ACTOR_ID = "1001";
export const RECIPIENT_ID = "1002";
export const PREVIEW_EVENT_IDS = {
  REPEAT: "repeat",
  STALE: "stale",
} as const;

export const EXPIRY_OPTIONS = {
  NEVER: "never",
  MONTH: "month",
} as const;

export const PREVIEW_ERRORS = {
  REQUIRED: "required",
  INVALID_EMAIL: "invalidEmail",
  DUPLICATE_EMAIL: "duplicateEmail",
  FORBIDDEN: "forbidden",
  OUT_OF_SCOPE: "outOfScope",
  DELEGATION: "delegation",
  SELF_ESCALATION: "selfEscalation",
  LAST_ADMIN: "lastAdmin",
  DUPLICATE_GRANT: "duplicateGrant",
  INVALID_TARGET: "invalidTarget",
  ERROR: "error",
  CONFLICT: "conflict",
} as const;

export const USER_TABS = {
  OVERVIEW: "overview",
  ACCESS: "access",
  SESSIONS: "sessions",
  ACTIVITY: "activity",
} as const;
