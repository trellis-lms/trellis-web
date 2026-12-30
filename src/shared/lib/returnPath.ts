import { RETURN_PATH_KEY, forgetReturnPath } from "./forgetReturnPath";

/**
 * Where somebody was going when they had to leave for their mail: confirming an address ends on a
 * page that knows nothing about how they arrived. Kept in this browser only, briefly, never sent
 * anywhere. Opened on another device it is simply not there.
 *
 * Callers pass a path already checked by `signInRedirect`, and check what they get back the same way.
 */
const LIFETIME_MS = 60 * 60 * 1000;

export function rememberReturnPath(path: string | null): void {
  try {
    if (!path) forgetReturnPath();
    else
      window.localStorage.setItem(RETURN_PATH_KEY, JSON.stringify({ path, until: Date.now() + LIFETIME_MS }));
  } catch {
    // Storage blocked: the link is pasted again after signing in.
  }
}

/** The remembered path, once: reading it forgets it. */
export function takeReturnPath(): string | null {
  try {
    const raw = window.localStorage.getItem(RETURN_PATH_KEY);
    if (!raw) return null;
    forgetReturnPath();
    const { path, until } = JSON.parse(raw) as { path?: unknown; until?: unknown };
    return typeof path === "string" && typeof until === "number" && until > Date.now() ? path : null;
  } catch {
    return null;
  }
}
