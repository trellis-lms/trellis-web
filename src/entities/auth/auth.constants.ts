import type { ErrorMessageMap } from "@/shared/api/errors";

export const AUTH_API = {
  REGISTER: "/api/auth/register",
  VERIFY_EMAIL: "/api/auth/verify-email",
  FORGOT_PASSWORD: "/api/auth/forgot-password",
  RESET_PASSWORD: "/api/auth/reset-password",
  LOGIN: "/api/auth/login",
  REFRESH: "/api/auth/refresh",
  LOGOUT: "/api/auth/logout",
  ME: "/api/auth/me",
} as const;

/** `localStorage` key of the signed-in hint: the expected access expiry only, never a token. */
export const SESSION_HINT_STORAGE_KEY = "trellis.session";
/** Why the backend ended the session, left for the browser's other tabs to say it too. */
export const SESSION_END_STORAGE_KEY = "trellis.sessionEnd";

/** Native identity and platform problem codes; TOKEN_EXPIRED also supports explicit mock mode. */
export const AUTH_ERRORS = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  ACCESS_DENIED: "ACCESS_DENIED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  REFRESH_TOKEN_INVALID: "REFRESH_TOKEN_INVALID",
  /** A sibling tab rotated the refresh token a moment ago; the session itself is alive. */
  REFRESH_TOKEN_SUPERSEDED: "REFRESH_TOKEN_SUPERSEDED",
  SESSION_REPLACED: "SESSION_REPLACED",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  USER_DISABLED: "USER_DISABLED",
  USER_ALREADY_EXISTS: "USER_ALREADY_EXISTS",
  ACTION_TOKEN_INVALID: "ACTION_TOKEN_INVALID",
  AUTH_METHOD_DISABLED: "AUTH_METHOD_DISABLED",
  AUTH_SETTINGS_CONFLICT: "AUTH_SETTINGS_CONFLICT",
} as const;
export type AuthErrorCode = (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS];

/**
 * A 401 with one of these means "the access token is stale, refresh and retry". The backend
 * answers an expired access token with UNAUTHENTICATED, like a missing one. Any other 401
 * (bad credentials, revoked refresh token) ends the attempt.
 */
export const REFRESHABLE_AUTH_CODES: readonly string[] = [
  AUTH_ERRORS.TOKEN_EXPIRED,
  AUTH_ERRORS.UNAUTHENTICATED,
];

/** A 401 with one of these means the session itself is over; refreshing cannot bring it back. */
export const SESSION_ENDING_AUTH_CODES: readonly string[] = [
  AUTH_ERRORS.REFRESH_TOKEN_INVALID,
  AUTH_ERRORS.SESSION_REPLACED,
];

export const AUTH_ERROR_MESSAGES: ErrorMessageMap = {
  [AUTH_ERRORS.INVALID_CREDENTIALS]: "auth.errors.invalidCredentials",
  [AUTH_ERRORS.EMAIL_NOT_VERIFIED]: "auth.errors.emailNotVerified",
  [AUTH_ERRORS.USER_DISABLED]: "auth.errors.userDisabled",
  [AUTH_ERRORS.USER_ALREADY_EXISTS]: "auth.errors.userAlreadyExists",
  [AUTH_ERRORS.ACTION_TOKEN_INVALID]: "auth.errors.actionTokenInvalid",
  [AUTH_ERRORS.REFRESH_TOKEN_INVALID]: "auth.errors.sessionExpired",
  [AUTH_ERRORS.AUTH_METHOD_DISABLED]: "auth.errors.authMethodDisabled",
  [AUTH_ERRORS.AUTH_SETTINGS_CONFLICT]: "auth.errors.authSettingsConflict",
};

/**
 * Flat permission codes, exactly as the backend's `@PermissionCatalog` classes declare them
 * (`resource:action`); the backend resolves them on every request. The admin area is about
 * managing notifications, so it is gated by `notification:manage` (no web-only permissions).
 */
export const PERMISSIONS = {
  NOTIFICATION_READ: "notification:read",
  NOTIFICATION_READ_STAFF: "notification:read-staff",
  NOTIFICATION_MANAGE: "notification:manage",
  VIDEO_STUDY_USE: "video-study:use",
  // What the backend's instructor role carries: an account holding it teaches.
  TEACH: "course:create",
  CAPTION_SOURCE_MANAGE: "caption-source:manage",
  CAPTION_KEY_MANAGE: "caption-source-key:manage",
  PUBLIC_VIDEO_MODERATE: "public-video:moderate",
  SETTINGS_READ: "settings:read",
  SETTINGS_WRITE: "settings:write",
  MAINTENANCE_MANAGE: "platform.maintenance:manage",
  AUDIT_READ: "platform.audit:read",
  AUDIT_EXPORT: "platform.audit:export",
  USER_READ: "user:read",
  USER_MANAGE: "user:manage",
  ROLE_GRANTS_MANAGE: "platform.role-grants:manage",
  EXAM_ROUND_MANAGE: "exam-round:manage",
  EXAM_ATTEMPT_RECOVER: "exam-attempt:recover",
  EXAM_DEVICE_READ: "exam-device:read",
} as const;
export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * Holding any of these opens the admin area; each section inside is gated by its own permission,
 * so an account that only reads users never sees the notification screens.
 */
export const ADMIN_ENTRY_PERMISSIONS: readonly Permission[] = [
  PERMISSIONS.NOTIFICATION_MANAGE,
  PERMISSIONS.USER_READ,
  PERMISSIONS.AUDIT_READ,
  PERMISSIONS.MAINTENANCE_MANAGE,
  PERMISSIONS.CAPTION_SOURCE_MANAGE,
  PERMISSIONS.PUBLIC_VIDEO_MODERATE,
  PERMISSIONS.EXAM_DEVICE_READ,
];
