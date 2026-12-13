import type { ErrorMessageMap } from "@/shared/api/errors";

/** Admin endpoint for the platform's enabled sign-in methods (backend `AdminAuthSettingsController`). */
export const AUTH_METHOD_SETTINGS_PATH = "/api/admin/settings/auth-methods";

/** Matches `UpdateAuthMethodSettingsValidator`: the backend rejects longer reasons. */
export const AUTH_METHOD_REASON_MAX_LENGTH = 500;

/** Error codes of the admin sign-in settings endpoint, as the backend returns them. */
export const AUTH_SETTINGS_ERRORS = {
  LAST_METHOD_REQUIRED: "AUTH_LAST_METHOD_REQUIRED",
  PASSWORD_REQUIRED: "AUTH_PASSWORD_REQUIRED",
  PROVIDER_NOT_CONFIGURED: "AUTH_PROVIDER_NOT_CONFIGURED",
} as const;

export const AUTH_SETTINGS_ERROR_MESSAGES: ErrorMessageMap = {
  [AUTH_SETTINGS_ERRORS.LAST_METHOD_REQUIRED]: "adminAccess.errors.lastAuthMethod",
  [AUTH_SETTINGS_ERRORS.PASSWORD_REQUIRED]: "adminAccess.errors.passwordRequired",
  [AUTH_SETTINGS_ERRORS.PROVIDER_NOT_CONFIGURED]: "adminAccess.errors.providerNotConfigured",
};
