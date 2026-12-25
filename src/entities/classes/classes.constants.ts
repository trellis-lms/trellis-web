export const CLASSES_API = {
  CLASSES: "/api/classes",
  CLASS: "/api/classes/:id",
  ARCHIVE: "/api/classes/:id/archive",
  RESTORE: "/api/classes/:id/restore",
  MEMBERS: "/api/classes/:id/members",
  MEMBER: "/api/classes/:id/members/:studentId",
  INVITES: "/api/classes/:id/invites",
  INVITE: "/api/classes/:id/invites/:inviteId",
  ACCEPT: "/api/class-invites/accept",
  MY_CLASSES: "/api/me/classes",
  MY_CLASS: "/api/me/classes/:id",
  MY_CLASSMATES: "/api/me/classes/:id/classmates",
} as const;

export const INVITE_STATUS = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REVOKED: "REVOKED",
  EXPIRED: "EXPIRED",
} as const;

/** The message key of each status under `teaching.classes.invitationStates`. */
export const INVITE_STATUS_KEYS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REVOKED: "revoked",
  EXPIRED: "expired",
} as const;

/** The backend's limits (`ClassDetailsValidator`), counted in characters as the user sees them. */
export const CLASS_NAME_MAX = 120;
export const CLASS_DESCRIPTION_MAX = 1000;

export const CLASS_PAGE_SIZE = 24;
export const MEMBER_PAGE_SIZE = 50;
export const CLASSMATE_PAGE_SIZE = 20;
export const INVITE_PAGE_SIZE = 50;

export const CLASS_ERROR_CODES = {
  VERSION_MISMATCH: "CLASS_VERSION_MISMATCH",
  ARCHIVE_BLOCKED: "CLASS_ARCHIVE_BLOCKED",
} as const;

/** Backend codes that have their own sentence; everything else maps by status. */
export const CLASS_ERROR_MESSAGES = {
  CLASS_NOT_FOUND: "teaching.classes.live.errors.classNotFound",
  CLASS_ARCHIVED: "teaching.classes.live.errors.archived",
  CLASS_NOT_ARCHIVED: "teaching.classes.live.errors.notArchived",
  CLASS_VERSION_MISMATCH: "teaching.classes.live.errors.conflict",
  CLASS_INVITE_NOT_FOUND: "teaching.classes.live.errors.inviteNotFound",
  CLASS_INVITE_NOT_PENDING: "teaching.classes.live.errors.inviteNotPending",
  CLASS_MEMBER_NOT_FOUND: "teaching.classes.live.errors.memberNotFound",
  CLASS_ARCHIVE_BLOCKED: "teaching.classes.archiveBlocked",
} as const;

/** What a student sees when a code cannot be used: one sentence, whatever the reason. */
export const JOIN_ERROR_MESSAGES = {
  CLASS_INVITE_NOT_FOUND: "learnerClasses.join.unusable",
  ACCESS_DENIED: "learnerClasses.join.notStudent",
} as const;
