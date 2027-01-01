import type { AuthMethods, TranslationRouting } from "./appConfig.types";

export const DEFAULT_AUTH_METHODS: AuthMethods = {
  password: true,
  google: false,
};

/** The routes by their backend names; the admin screen and video study both read them. */
export const ON_DEVICE_ROUTES = {
  THEN_SERVER: "ON_DEVICE_THEN_SERVER",
  ON_DEVICE_ONLY: "ON_DEVICE_ONLY",
  SERVER_ONLY: "SERVER_ONLY",
} as const satisfies Record<string, TranslationRouting["onDevice"]>;

export const OTHER_BROWSER_ROUTES = {
  SERVER: "SERVER",
  OFF: "OFF",
} as const satisfies Record<string, TranslationRouting["otherBrowsers"]>;

export const DEFAULT_TRANSLATION_ROUTING: TranslationRouting = {
  onDevice: ON_DEVICE_ROUTES.THEN_SERVER,
  otherBrowsers: OTHER_BROWSER_ROUTES.SERVER,
  shareBrowserTranslations: true,
};

export const APP_CONFIG_PATH = "/api/app-config";

export const AUTH_METHODS_STORAGE_KEY = "trellis.authMethods";
