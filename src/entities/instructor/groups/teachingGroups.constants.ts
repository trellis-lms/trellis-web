export const TEACHING_ASSIGNMENT_STATES = { DRAFT: "draft", ASSIGNED: "assigned" } as const;
export const TEACHING_NOTIFICATION_STATES = { PENDING: "pending", FAILED: "failed" } as const;
export const TEACHING_ACTIONS = { SAVE: "saveAssignment", ASSIGN: "assignCourse" } as const;
export const TEACHING_ERRORS = {
  DUE: "assignmentDue",
  EXCEPTION: "assignmentException",
  DUPLICATE: "assignmentDuplicate",
  STALE: "membershipChanged",
  VERSION: "assignmentVersion",
  LOCKED: "assignmentLocked",
  CONFIRM: "assignmentConfirm",
} as const;
export const TEACHING_ZONE = "UTC+07:00";
export const TEACHING_OFFSET = "+07:00";
export const TEACHING_OFFSET_MINUTES = 420;
export const MILLISECONDS_PER_MINUTE = 60000;
export const NEW_ASSIGNMENT_KEY = "newCourseAssignment";
export const TEACHING_DEFAULT_DUE = "2026-12-20 17:00";

export const TEACHING_FOUNDATIONS_ID = "cohort-foundations";
export const TEACHING_REMOVED_MEMBER_ID = "1005";

export const TEACHING_IANA_ZONE = "Asia/Ho_Chi_Minh";
export const PERSONAL_CLASS_ACTIONS = {
  CREATE: "create",
  EDIT: "edit",
  ARCHIVE: "archive",
  INVITE: "invite",
  REVOKE_INVITE: "revokeInvite",
  REMOVE_MEMBER: "removeMember",
} as const;
export const CLASS_INVITATION_STATES = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  EXPIRED: "expired",
  REVOKED: "revoked",
} as const;
export const CLASS_CLOCKS = { INITIAL: "2026-12-03T02:00:00Z", LATER: "2026-12-13T02:00:00Z" } as const;
export const CLASS_INVITE_LIFETIME_DAYS = 7;
export const MILLISECONDS_PER_DAY = 86400000;
export const PERSONAL_GRANT_UNTIL = "2099-12-31T00:00:00Z";
export const PERSONAL_CLASS_LIMITS = { NAME: 120, DESCRIPTION: 1000 } as const;
