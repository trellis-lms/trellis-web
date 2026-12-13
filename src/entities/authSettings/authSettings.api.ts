import { get, put } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";
import { AUTH_METHOD_SETTINGS_PATH } from "./authSettings.constants";

export type AuthMethodSettings = components["schemas"]["AdminAuthMethodSettingsView"];
export type AuthMethodSettingsUpdate = components["schemas"]["UpdateAuthMethodSettingsRequest"];

export const authSettingsApi = {
  get: (signal?: AbortSignal) => get<AuthMethodSettings>(AUTH_METHOD_SETTINGS_PATH, { signal }),
  update: (body: AuthMethodSettingsUpdate) => put<AuthMethodSettings>(AUTH_METHOD_SETTINGS_PATH, body),
};
