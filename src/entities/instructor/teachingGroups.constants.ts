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
