import { AUTH_METHODS_STORAGE_KEY, DEFAULT_AUTH_METHODS } from "./appConfig.constants";
import type { AuthMethods } from "./appConfig.types";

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

export function writeCachedAuthMethods(authMethods: AuthMethods): void {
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
