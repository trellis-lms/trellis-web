import type { ErrorMessageMap } from "@/shared/api/errors";
import type {
  AdminUserProtection,
  AdminUserStatus,
  AdminUserType,
  SessionEndReason,
} from "./adminUsers.types";

export const ADMIN_USERS_API = {
  LIST: "/api/admin/users",
  DETAIL: "/api/admin/users/:userId",
  SESSIONS: "/api/admin/users/:userId/sessions",
  SUSPEND: "/api/admin/users/:userId/suspend",
  RESTORE: "/api/admin/users/:userId/restore",
  SET_PASSWORD: "/api/admin/users/:userId/password",
  REVOKE_SESSIONS: "/api/admin/users/:userId/sessions/revoke",
  REVOKE_SESSION: "/api/admin/users/:userId/sessions/:sessionId/revoke",
} as const;

/** Query-string names of the directory; the URL of the screen uses the same ones. */
export const ADMIN_USER_QUERY = {
  SEARCH: "q",
  STATUS: "status",
  TYPE: "type",
  ROLE: "role",
  CREATED: "created",
  SIGNED_IN: "signedIn",
} as const;

/**
 * How recently an account was created; each value is also an i18n key segment. Relative windows,
 * not dates, because "who joined this week" is the question an admin actually asks.
 */
export const ADMIN_USER_CREATED_WINDOWS = { WEEK: "7d", MONTH: "30d", QUARTER: "90d" } as const;

/** When an account last signed in; `idle` is "not for a month", `never` has no sign-in at all. */
export const ADMIN_USER_SIGN_IN_WINDOWS = {
  WEEK: "7d",
  MONTH: "30d",
  IDLE: "idle",
  NEVER: "never",
} as const;

/** Days each window spans; `idle` reuses the month, from the other side. */
export const ADMIN_USER_WINDOW_DAYS = { WEEK: 7, MONTH: 30, QUARTER: 90 } as const;

/** Parameters the list endpoint takes for the two windows; the screen's address keeps the window itself. */
export const ADMIN_USER_LIST_PARAMS = {
  CREATED_FROM: "createdFrom",
  SIGNED_IN_FROM: "lastSignInFrom",
  SIGNED_IN_TO: "lastSignInTo",
  NEVER_SIGNED_IN: "neverSignedIn",
} as const;

/** Values come from the contract: a changed enum breaks the build here instead of drifting. */
export const ADMIN_USER_STATUSES = {
  PENDING_VERIFICATION: "PENDING_VERIFICATION",
  ACTIVE: "ACTIVE",
  DISABLED: "DISABLED",
} as const satisfies Record<AdminUserStatus, AdminUserStatus>;

export const ADMIN_USER_TYPES = {
  USER: "USER",
  SERVICE: "SERVICE",
} as const satisfies Record<AdminUserType, AdminUserType>;

export const ADMIN_USER_PROTECTIONS = {
  SERVICE: "SERVICE",
  RECOVERY: "RECOVERY",
  DELETED: "DELETED",
  LAST_ADMIN: "LAST_ADMIN",
} as const satisfies Record<AdminUserProtection, AdminUserProtection>;

export const ADMIN_USER_NAME_MAX_LENGTH = 200;
export const ADMIN_USER_EMAIL_MAX_LENGTH = 320;
/** Field names of `UpdateUserRequest`, as a validation problem reports them. */
export const ADMIN_USER_FIELDS = { NAME: "displayName", EMAIL: "email" } as const;

export const SESSION_END_REASONS = {
  LOGOUT: "LOGOUT",
  REPLACED: "REPLACED",
  PASSWORD_RESET: "PASSWORD_RESET",
  REPLAY: "REPLAY",
  ADMIN_REVOKED: "ADMIN_REVOKED",
  ACCOUNT_DISABLED: "ACCOUNT_DISABLED",
  EXPIRED: "EXPIRED",
} as const satisfies Record<SessionEndReason, SessionEndReason>;

export const ADMIN_USER_PAGE_SIZE = 20;
export const ADMIN_USER_SESSION_PAGE_SIZE = 10;
/** Matches `user_admin_action.reason VARCHAR(500)` on the backend (`UserAdminLimits`). */
export const ADMIN_USER_REASON_MAX_LENGTH = 500;
/** How long typing in the search box waits before the directory is queried again. */
export const ADMIN_USER_SEARCH_DEBOUNCE_MS = 400;

/** Backend `IdentityErrorCode` values of the user lifecycle (all 409). */
export const ADMIN_USER_ERRORS = {
  LAST_ADMIN_ACCOUNT: "LAST_ADMIN_ACCOUNT",
  SELF_SUSPEND: "SELF_SUSPEND",
  USER_ALREADY_DISABLED: "USER_ALREADY_DISABLED",
  USER_NOT_DISABLED: "USER_NOT_DISABLED",
  ACCOUNT_PROTECTED: "ACCOUNT_PROTECTED",
  SELF_PASSWORD_SET: "SELF_PASSWORD_SET",
  PASSWORD_NOT_SUPPORTED: "PASSWORD_NOT_SUPPORTED",
  AUTH_METHOD_DISABLED: "AUTH_METHOD_DISABLED",
  SELF_DELETE: "SELF_DELETE",
  ACCOUNT_READ_ONLY: "ACCOUNT_READ_ONLY",
  ACCOUNT_DELETED: "ACCOUNT_DELETED",
  EMAIL_TAKEN: "EMAIL_TAKEN",
  EMAIL_MANAGED_EXTERNALLY: "EMAIL_MANAGED_EXTERNALLY",
  MAIL_NOT_AVAILABLE: "MAIL_NOT_AVAILABLE",
} as const;

export const ADMIN_USER_ERROR_MESSAGES: ErrorMessageMap = {
  [ADMIN_USER_ERRORS.LAST_ADMIN_ACCOUNT]: "adminAccess.userDirectory.errors.lastAdmin",
  [ADMIN_USER_ERRORS.SELF_SUSPEND]: "adminAccess.userDirectory.errors.selfSuspend",
  [ADMIN_USER_ERRORS.USER_ALREADY_DISABLED]: "adminAccess.userDirectory.errors.alreadyDisabled",
  [ADMIN_USER_ERRORS.USER_NOT_DISABLED]: "adminAccess.userDirectory.errors.notDisabled",
  [ADMIN_USER_ERRORS.ACCOUNT_PROTECTED]: "adminAccess.userDirectory.errors.accountProtected",
  [ADMIN_USER_ERRORS.SELF_PASSWORD_SET]: "adminAccess.userDirectory.errors.selfPassword",
  [ADMIN_USER_ERRORS.PASSWORD_NOT_SUPPORTED]: "adminAccess.userDirectory.errors.passwordNotSupported",
  [ADMIN_USER_ERRORS.AUTH_METHOD_DISABLED]: "auth.errors.authMethodDisabled",
  [ADMIN_USER_ERRORS.SELF_DELETE]: "adminAccess.userDirectory.errors.selfDelete",
  [ADMIN_USER_ERRORS.ACCOUNT_READ_ONLY]: "adminAccess.userDirectory.errors.readOnly",
  [ADMIN_USER_ERRORS.ACCOUNT_DELETED]: "adminAccess.userDirectory.errors.deleted",
  [ADMIN_USER_ERRORS.EMAIL_TAKEN]: "adminAccess.userDirectory.errors.emailTaken",
  [ADMIN_USER_ERRORS.EMAIL_MANAGED_EXTERNALLY]: "adminAccess.userDirectory.errors.emailManaged",
  [ADMIN_USER_ERRORS.MAIL_NOT_AVAILABLE]: "adminAccess.userDirectory.errors.mailNotAvailable",
};

/** The "no filter" choice of the status and type selectors; never sent to the backend. */
export const ADMIN_USER_FILTER_ALL = "all";

/** What an administrator can do to one account; each has its own endpoint and its own copy. */
export const USER_ACTIONS = {
  SUSPEND: "suspend",
  RESTORE: "restore",
  REVOKE_SESSIONS: "revokeSessions",
  REVOKE_SESSION: "revokeSession",
} as const;
