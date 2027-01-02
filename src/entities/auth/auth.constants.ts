import type { ErrorMessageMap } from "@/shared/api/errors";

export const AUTH_API = {
  REGISTER: "/api/auth/register",
  VERIFY_EMAIL: "/api/auth/verify-email",
  RESEND_VERIFICATION: "/api/auth/resend-verification",
  FORGOT_PASSWORD: "/api/auth/forgot-password",
  RESET_PASSWORD: "/api/auth/reset-password",
  LOGIN: "/api/auth/login",
  TEMPORARY_PASSWORD: "/api/auth/temporary-password",
  REFRESH: "/api/auth/refresh",
  LOGOUT: "/api/auth/logout",
  ME: "/api/auth/me",
  // Sign in with Google. `OAUTH_AUTHORIZATION` and `OAUTH_SIGN_IN` exist on the backend only and
  // answer the BFF alone; `OAUTH_START`, `OAUTH_CALLBACK` and `OAUTH_COMPLETION` on this host only;
  // `OAUTH_LINK` on both, the BFF's route taking the link token from its cookie.
  OAUTH_AUTHORIZATION: "/api/auth/oauth/authorization",
  OAUTH_SIGN_IN: "/api/auth/oauth/sign-in",
  OAUTH_LINK: "/api/auth/oauth/link",
  OAUTH_START: "/api/auth/oauth/start",
  OAUTH_CALLBACK: "/api/auth/oauth",
  OAUTH_COMPLETION: "/api/auth/oauth/completion",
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
  ACTION_TOKEN_INVALID: "ACTION_TOKEN_INVALID",
  AUTH_METHOD_DISABLED: "AUTH_METHOD_DISABLED",
  AUTH_SETTINGS_CONFLICT: "AUTH_SETTINGS_CONFLICT",
  AUTH_PROVIDER_NOT_CONFIGURED: "AUTH_PROVIDER_NOT_CONFIGURED",
  OAUTH_REDIRECT_URI_NOT_ALLOWED: "OAUTH_REDIRECT_URI_NOT_ALLOWED",
  OAUTH_SIGN_IN_REJECTED: "OAUTH_SIGN_IN_REJECTED",
  OAUTH_EMAIL_NOT_VERIFIED: "OAUTH_EMAIL_NOT_VERIFIED",
  OAUTH_LINK_REQUIRED: "OAUTH_LINK_REQUIRED",
  OAUTH_LINK_TOKEN_INVALID: "OAUTH_LINK_TOKEN_INVALID",
  /** The web host's own: the link page shows an older request than the one in the cookie. */
  OAUTH_LINK_CHANGED: "WEB_OAUTH_LINK_CHANGED",
  OAUTH_ACCOUNT_CONFLICT: "OAUTH_ACCOUNT_CONFLICT",
  OAUTH_PROVIDER_UNAVAILABLE: "OAUTH_PROVIDER_UNAVAILABLE",
  /** The password was set by somebody else; its owner has to choose another to sign in. */
  PASSWORD_CHANGE_REQUIRED: "PASSWORD_CHANGE_REQUIRED",
  PASSWORD_UNCHANGED: "PASSWORD_UNCHANGED",
  RATE_LIMITED: "RATE_LIMITED",
  SERVER_OVERLOADED: "SERVER_OVERLOADED",
  MAIL_NOT_AVAILABLE: "MAIL_NOT_AVAILABLE",
  VALIDATION_FAILED: "VALIDATION_FAILED",
  MALFORMED_REQUEST: "MALFORMED_REQUEST",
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
  [AUTH_ERRORS.ACTION_TOKEN_INVALID]: "auth.errors.actionTokenInvalid",
  [AUTH_ERRORS.REFRESH_TOKEN_INVALID]: "auth.errors.sessionExpired",
  [AUTH_ERRORS.AUTH_METHOD_DISABLED]: "auth.errors.authMethodDisabled",
  [AUTH_ERRORS.AUTH_SETTINGS_CONFLICT]: "auth.errors.authSettingsConflict",
  [AUTH_ERRORS.PASSWORD_CHANGE_REQUIRED]: "auth.errors.passwordChangeRequired",
  [AUTH_ERRORS.PASSWORD_UNCHANGED]: "auth.errors.passwordUnchanged",
  [AUTH_ERRORS.MAIL_NOT_AVAILABLE]: "auth.mailOff.error",
  // The backend's detail for these is English and names no field.
  [AUTH_ERRORS.VALIDATION_FAILED]: "errors.validation",
  [AUTH_ERRORS.MALFORMED_REQUEST]: "errors.validation",
};

/**
 * For `getApiErrorMessage` on a sign-in screen. The backend types several of these codes as
 * validation problems, whose own detail would otherwise be shown.
 */
export const AUTH_ERROR_OPTIONS = {
  codeMessages: AUTH_ERROR_MESSAGES,
  validationMessages: AUTH_ERROR_MESSAGES,
} as const;

/** The registration rules of the backend; a password anyone sets follows them. */
export const PASSWORD_LENGTH = { MIN: 8, MAX: 128 } as const;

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
  // An account that may open the teaching home teaches; the backend draws the same line.
  TEACH: "exam-round:read",
  CAPTION_SOURCE_MANAGE: "caption-source:manage",
  CAPTION_KEY_MANAGE: "caption-source-key:manage",
  TRANSLATION_PROVIDER_MANAGE: "translation-provider:manage",
  TRANSLATION_KEY_MANAGE: "translation-provider-key:manage",
  PUBLIC_VIDEO_MODERATE: "public-video:moderate",
  SETTINGS_READ: "settings:read",
  SETTINGS_WRITE: "settings:write",
  MAINTENANCE_MANAGE: "platform.maintenance:manage",
  SEO_MANAGE: "platform.seo:manage",
  AUDIT_READ: "platform.audit:read",
  AUDIT_EXPORT: "platform.audit:export",
  USER_READ: "user:read",
  USER_MANAGE: "user:manage",
  USER_SET_PASSWORD: "user:set-password",
  USER_DELETE: "user:delete",
  ROLE_GRANTS_MANAGE: "platform.role-grants:manage",
  EXAM_ROUND_MANAGE: "exam-round:manage",
  EXAM_ATTEMPT_RECOVER: "exam-attempt:recover",
  EXAM_DEVICE_READ: "exam-device:read",
  FEEDBACK_MANAGE: "feedback:manage",
  MAIL_SETTINGS_MANAGE: "mail-settings:manage",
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
  PERMISSIONS.SEO_MANAGE,
  PERMISSIONS.SETTINGS_READ,
  PERMISSIONS.CAPTION_SOURCE_MANAGE,
  PERMISSIONS.TRANSLATION_PROVIDER_MANAGE,
  PERMISSIONS.PUBLIC_VIDEO_MODERATE,
  PERMISSIONS.EXAM_DEVICE_READ,
  PERMISSIONS.FEEDBACK_MANAGE,
  PERMISSIONS.MAIL_SETTINGS_MANAGE,
];
