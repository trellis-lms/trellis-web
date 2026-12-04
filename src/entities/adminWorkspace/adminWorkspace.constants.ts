export const WORKSPACE_ACTIONS = {
  SUSPEND_ENROLLMENT: "suspendEnrollment",
  RESTORE_ENROLLMENT: "restoreEnrollment",
  SAVE_SETTING: "saveSetting",
  ROLLBACK_SETTING: "rollbackSetting",
  SAVE_ANNOUNCEMENT: "saveAnnouncement",
  PUBLISH_ANNOUNCEMENT: "publishAnnouncement",
  ARCHIVE_ANNOUNCEMENT: "archiveAnnouncement",
} as const;

export const WORKSPACE_VIEWS = {
  ORGANIZATIONS: "organizations",
  COHORTS: "cohorts",
  COURSES: "courses",
} as const;

export const ENROLLMENT_STATES = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
} as const;

export const PRIVACY_STATES = {
  REQUESTED: "requested",
  PROCESSING: "processing",
  COMPLETED: "completed",
  RETENTION_HOLD: "retentionHold",
} as const;

export const SOURCE_STATES = {
  CURRENT: "current",
  STALE: "stale",
  UNAVAILABLE: "unavailable",
} as const;

export const SETTING_KINDS = {
  NUMBER: "number",
  BOOLEAN: "boolean",
} as const;

export const SETTING_IDS = {
  UPLOAD_LIMIT: "uploadLimitMiB",
  INACTIVITY: "inactivityMinutes",
  NOTIFICATION_SEARCH: "notificationSearch",
} as const;

export const BOOLEAN_VALUES = {
  ON: "true",
  OFF: "false",
} as const;

export const TIME_WINDOWS = {
  ALL: "all",
  TODAY: "today",
} as const;

export const WORKSPACE_ERRORS = {
  INVALID_SETTING: "invalidSetting",
  LOCKED: "locked",
  ENROLLMENT_POLICY: "enrollmentPolicy",
} as const;
