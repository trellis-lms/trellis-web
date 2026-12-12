import { get } from "@/shared/api/http";

/**
 * Feature flags the server sends in `GET /api/app-config`. Typed, so a misspelt flag is a
 * compile error (DataHub's hook takes a plain string).
 *
 * Every default is the safe value: what the UI shows before config arrives, when the request
 * fails, and for a flag an older backend does not know. Review the flag-off branch as carefully
 * as the flag-on branch.
 */
export type FeatureFlags = {
  /** Sample: search box on the notification list. */
  notificationSearch: boolean;
  /** YouTube transcript study (/video). Mock-only until the backend contract lands. */
  videoStudy: boolean;
};
export type FeatureFlagKey = keyof FeatureFlags;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  notificationSearch: false,
  // On outside production so the mock is reachable without a config round trip; off in a real build.
  videoStudy: process.env.NODE_ENV !== "production",
};

/** Enabled sign-in methods sent in `GET /api/app-config`. Safe default keeps password sign-in on. */
export type AuthMethods = {
  password: boolean;
  google: boolean;
};

export const DEFAULT_AUTH_METHODS: AuthMethods = {
  password: true,
  google: false,
};

export const APP_CONFIG_PATH = "/api/app-config";

/** localStorage keys for the last app-config seen, so the next load does not flash the defaults. */
export const FEATURE_FLAGS_STORAGE_KEY = "trellis.featureFlags";
export const AUTH_METHODS_STORAGE_KEY = "trellis.authMethods";

export type AppConfig = {
  featureFlags: Partial<FeatureFlags>;
  authMethods?: Partial<AuthMethods>;
};

export type ResolvedAppConfig = {
  featureFlags: FeatureFlags;
  authMethods: AuthMethods;
};

export const featureFlagKeys = {
  all: ["appConfig"] as const,
};

export async function fetchAppConfig(signal?: AbortSignal): Promise<ResolvedAppConfig> {
  const config = await get<AppConfig>(APP_CONFIG_PATH, { signal, anonymous: true });
  const featureFlags = { ...DEFAULT_FEATURE_FLAGS, ...config.featureFlags };
  const authMethods = { ...DEFAULT_AUTH_METHODS, ...config.authMethods };
  writeCachedFlags(featureFlags);
  writeCachedAuthMethods(authMethods);
  return { featureFlags, authMethods };
}

let cachedRaw: string | null = null;
let cachedFlags: FeatureFlags = DEFAULT_FEATURE_FLAGS;

/**
 * Last flags seen, or the defaults. Returns the same object while storage is unchanged, as
 * `useSyncExternalStore` requires. Storage can throw (private mode, blocked site data).
 */
export function readCachedFlags(): FeatureFlags {
  try {
    const raw = window.localStorage.getItem(FEATURE_FLAGS_STORAGE_KEY);
    if (raw === cachedRaw) return cachedFlags;
    cachedRaw = raw;
    cachedFlags = raw
      ? { ...DEFAULT_FEATURE_FLAGS, ...(JSON.parse(raw) as Partial<FeatureFlags>) }
      : DEFAULT_FEATURE_FLAGS;
  } catch {
    cachedFlags = DEFAULT_FEATURE_FLAGS;
  }
  return cachedFlags;
}

function writeCachedFlags(flags: FeatureFlags): void {
  try {
    window.localStorage.setItem(FEATURE_FLAGS_STORAGE_KEY, JSON.stringify(flags));
  } catch {
    // Not caching only costs a flash of defaults on the next load.
  }
}

let cachedAuthMethodsRaw: string | null = null;
let cachedAuthMethods: AuthMethods = DEFAULT_AUTH_METHODS;

/** Last auth-method settings seen, or the safe defaults. Memoized for `useSyncExternalStore`. */
export function readCachedAuthMethods(): AuthMethods {
  try {
    const raw = window.localStorage.getItem(AUTH_METHODS_STORAGE_KEY);
    if (raw === cachedAuthMethodsRaw) return cachedAuthMethods;
    cachedAuthMethodsRaw = raw;
    cachedAuthMethods = raw ? parseCachedAuthMethods(JSON.parse(raw)) : DEFAULT_AUTH_METHODS;
  } catch {
    cachedAuthMethods = DEFAULT_AUTH_METHODS;
  }
  return cachedAuthMethods;
}

function writeCachedAuthMethods(authMethods: AuthMethods): void {
  try {
    window.localStorage.setItem(AUTH_METHODS_STORAGE_KEY, JSON.stringify(authMethods));
  } catch {
    // Not caching only costs a flash of defaults on the next load.
  }
}

/** Keeps only boolean fields: the cache is user-writable storage, so its shape is not trusted. */
function parseCachedAuthMethods(value: unknown): AuthMethods {
  if (typeof value !== "object" || value === null) return DEFAULT_AUTH_METHODS;
  const password = Reflect.get(value, "password");
  const google = Reflect.get(value, "google");
  return {
    password: typeof password === "boolean" ? password : DEFAULT_AUTH_METHODS.password,
    google: typeof google === "boolean" ? google : DEFAULT_AUTH_METHODS.google,
  };
}
