import type { AuthMethods } from "./appConfig.types";

export const DEFAULT_AUTH_METHODS: AuthMethods = {
  password: true,
  google: false,
};

export const APP_CONFIG_PATH = "/api/app-config";

export const AUTH_METHODS_STORAGE_KEY = "trellis.authMethods";
