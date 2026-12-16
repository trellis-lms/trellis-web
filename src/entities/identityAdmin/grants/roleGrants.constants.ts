import type { ErrorMessageMap } from "@/shared/api/errors";

export const ROLE_GRANTS_API = {
  LIST: "/api/platform/role-grants",
  ITEM: "/api/platform/role-grants/:grantId",
} as const;

/** Query-string names the grants list filters by, besides the cursor. */
export const ROLE_GRANT_QUERY = {
  SUBJECT_ID: "subjectId",
  SUBJECT_TYPE: "subjectType",
} as const;

/** The scope that means "everywhere": both parts are `*` (backend `ResourceScope.GLOBAL`). */
export const GLOBAL_SCOPE = { TYPE: "*", ID: "*" } as const;

/**
 * Roles an administrator may hand out from the user screen, all at the global scope. The backend
 * has no endpoint that lists roles, so the names (seeded by its changesets) are listed here; an
 * unknown one answers 404 and is shown as an error. `course-owner` and the worker role are left
 * out on purpose: the first is scoped to one course, the second belongs to a service account.
 */
export const GRANTABLE_ROLES = {
  PLATFORM_ADMIN: "platform-admin",
  INSTRUCTOR: "instructor",
  LEARNER: "learner",
  STAFF: "staff",
  NOTIFICATION_READER: "notification-reader",
  NOTIFICATION_ADMIN: "notification-admin",
} as const;

export const ROLE_GRANT_PAGE_SIZE = 50;

/** Backend `IdentityErrorCode` values a grant can answer with, besides the shared 409s of the user lifecycle. */
export const ROLE_GRANT_ERRORS = {
  ROLE_GRANT_NOT_FOUND: "ROLE_GRANT_NOT_FOUND",
  GRANT_SUBJECT_NOT_FOUND: "GRANT_SUBJECT_NOT_FOUND",
  INVALID_GRANT_SUBJECT: "INVALID_GRANT_SUBJECT",
} as const;

export const ROLE_GRANT_ERROR_MESSAGES: ErrorMessageMap = {
  [ROLE_GRANT_ERRORS.ROLE_GRANT_NOT_FOUND]: "adminAccess.userDirectory.errors.grantNotFound",
  [ROLE_GRANT_ERRORS.GRANT_SUBJECT_NOT_FOUND]: "adminAccess.userDirectory.errors.notFound",
  [ROLE_GRANT_ERRORS.INVALID_GRANT_SUBJECT]: "adminAccess.userDirectory.errors.invalidSubject",
};
