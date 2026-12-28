"use client";

import { useSyncExternalStore } from "react";
import { ApiError } from "@/shared/api/apiError";
import { getQueryClient } from "@/shared/api/queryClient";
import { configureAuth } from "@/shared/api/http";
import { refreshDueAt } from "@/shared/api/refreshTiming";
import { authApi } from "./auth.api";
import { SESSION_NOTICES, setSessionNotice, toSessionNotice, type SessionNotice } from "./auth.notice";
import {
  AUTH_ERRORS,
  REFRESHABLE_AUTH_CODES,
  SESSION_END_STORAGE_KEY,
  SESSION_ENDING_AUTH_CODES,
  SESSION_HINT_STORAGE_KEY,
} from "./auth.constants";

/**
 * The browser's view of the session. It holds no token: the BFF keeps them in an httpOnly cookie
 * that scripts cannot read, so all this module knows is that the browser is signed in and when
 * the access token is expected to lapse (a hint that times the early refresh, nothing secret).
 * The hint lives in localStorage so a reload and the other tabs see it. The user is server state
 * in the React Query cache (`authKeys.me()`).
 */

type SessionSnapshot = {
  signedIn: boolean;
  /** Epoch ms the access token is expected to lapse; null when signed out. */
  accessExpiresAt: number | null;
  /** Epoch ms from which to refresh ahead of expiry; null for never. */
  refreshDueAt: number | null;
  /** False until storage has been read in the browser, so guards do not redirect too early. */
  hydrated: boolean;
};

const SIGNED_OUT = { signedIn: false, accessExpiresAt: null, refreshDueAt: null } as const;
const SERVER_SNAPSHOT: SessionSnapshot = { ...SIGNED_OUT, hydrated: false };
let snapshot: SessionSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();
const localDataCleanups = new Set<() => void | Promise<void>>();
let pendingCleanup = Promise.resolve();
/** Id of the account the browser-local data belongs to. */
const LOCAL_DATA_OWNER_KEY = "trellis.localDataOwner";

/**
 * Registers a cleanup for data a feature keeps in this browser. It runs on an explicit sign-out and
 * when another account signs in, not when a session merely expires: some of that data has no copy
 * on the server. Lets features take part without an `entities -> features` import.
 */
export function registerLocalDataCleanup(cleanup: () => void | Promise<void>): () => void {
  localDataCleanups.add(cleanup);
  return () => {
    localDataCleanups.delete(cleanup);
  };
}

function runLocalDataCleanups(): void {
  const cleanups = Array.from(localDataCleanups, async (cleanup) => cleanup());
  // Strict Mode can claim the same owner again while its IndexedDB deletion is still pending.
  pendingCleanup = Promise.allSettled([pendingCleanup, ...cleanups]).then(() => undefined);
}

/** The user asked to leave: the next person on this browser must not find their data. */
export function forgetLocalData(): void {
  runLocalDataCleanups();
  try {
    window.localStorage.removeItem(LOCAL_DATA_OWNER_KEY);
  } catch {
    // Storage blocked: nothing was recorded.
  }
}

/** Call once the signed-in account is known, before its screens read any local data. */
export function claimLocalData(userId: string): Promise<void> {
  try {
    const owner = window.localStorage.getItem(LOCAL_DATA_OWNER_KEY);
    if (owner === userId) return pendingCleanup;
    if (owner !== null) runLocalDataCleanups();
    window.localStorage.setItem(LOCAL_DATA_OWNER_KEY, userId);
  } catch {
    // Storage blocked: ownership cannot be tracked, and the session ends with the tab.
  }
  return pendingCleanup;
}

function emit(next: SessionSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

function readStorage(): SessionSnapshot {
  try {
    const raw = window.localStorage.getItem(SESSION_HINT_STORAGE_KEY);
    const stored: unknown = raw ? JSON.parse(raw) : null;
    const hint = (typeof stored === "object" && stored !== null ? stored : {}) as {
      accessExpiresAt?: unknown;
      refreshDueAt?: unknown;
    };
    const expiresAt = hint.accessExpiresAt;
    if (typeof expiresAt === "number") {
      // A hint written without the due time: work it out from what is left.
      const due =
        typeof hint.refreshDueAt === "number" || hint.refreshDueAt === null
          ? hint.refreshDueAt
          : refreshDueAt(expiresAt, Date.now());
      return { signedIn: true, accessExpiresAt: expiresAt, refreshDueAt: due, hydrated: true };
    }
    // An older build kept the token pair under this key. Drop it rather than leave it readable.
    if (raw) window.localStorage.removeItem(SESSION_HINT_STORAGE_KEY);
    return { ...SIGNED_OUT, hydrated: true };
  } catch {
    return { ...SIGNED_OUT, hydrated: true };
  }
}

/** The BFF has set the session cookie (sign-in) or rotated it (refresh): note the new expiry. */
export function startSession(accessExpiresAt: string): void {
  const expiresAt = Date.parse(accessExpiresAt);
  const hint = { accessExpiresAt: expiresAt, refreshDueAt: refreshDueAt(expiresAt, Date.now()) };
  try {
    window.localStorage.removeItem(SESSION_END_STORAGE_KEY);
    window.localStorage.setItem(SESSION_HINT_STORAGE_KEY, JSON.stringify(hint));
  } catch {
    // Storage blocked: the hint lasts until the tab closes, and the cookie still holds the session.
  }
  emit({ signedIn: true, ...hint, hydrated: true });
}

/** What to tell the user about a session the backend ended; a plain sign-out says nothing. */
function noticeOf(code: string | undefined): SessionNotice | null {
  if (code === AUTH_ERRORS.SESSION_REPLACED) return SESSION_NOTICES.REPLACED;
  return code === AUTH_ERRORS.REFRESH_TOKEN_INVALID ? SESSION_NOTICES.ENDED : null;
}

/** The reason another tab left behind when it ended the session. */
function endedElsewhere(): SessionNotice | null {
  try {
    return toSessionNotice(window.localStorage.getItem(SESSION_END_STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * The session is over (sign-out, revoked, expired): forget it and every cached server answer.
 * `code` is the backend's reason when it ended the session itself.
 */
export function endSession(code?: string): void {
  const notice = noticeOf(code);
  if (notice) setSessionNotice(notice);
  try {
    // Written before the hint goes: the other tabs read it when they see the hint disappear.
    if (notice) window.localStorage.setItem(SESSION_END_STORAGE_KEY, notice);
    window.localStorage.removeItem(SESSION_HINT_STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was recorded.
  }
  getQueryClient().removeQueries();
  emit({ ...SIGNED_OUT, hydrated: true });
}

if (typeof window !== "undefined") {
  snapshot = readStorage();
  // Another tab signing in, refreshing or out rewrites the same key.
  window.addEventListener("storage", (event) => {
    if (event.key !== SESSION_HINT_STORAGE_KEY && event.key !== null) return;
    const next = readStorage();
    if (!next.signedIn) {
      // Set before the guard sees the session end and sends this tab to sign-in.
      const notice = snapshot.signedIn ? endedElsewhere() : null;
      if (notice) setSessionNotice(notice);
      getQueryClient().removeQueries();
    }
    emit(next);
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Current session. Server render and hydration see `hydrated: false`. */
export function useSession(): SessionSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
}

configureAuth({
  isSignedIn: () => snapshot.signedIn,
  accessExpiresAt: () => snapshot.accessExpiresAt,
  refreshDueAt: () => snapshot.refreshDueAt,
  isRefreshable: (code) => REFRESHABLE_AUTH_CODES.includes(code),
  endsSession: (code) => SESSION_ENDING_AUTH_CODES.includes(code),
  refresh: async () => {
    try {
      startSession((await authApi.refresh()).accessExpiresAt);
    } catch (error) {
      // A sibling window rotated the token a moment ago and its cookie is the newer one: the
      // session is alive, so the caller replays its request with that cookie.
      if (error instanceof ApiError && error.code === AUTH_ERRORS.REFRESH_TOKEN_SUPERSEDED) return;
      throw error;
    }
  },
  // Clearing the session is enough: RequireAuth sees it end and sends the user to the login page
  // with a redirect back, and public pages simply render signed out.
  onSessionEnd: (code) => endSession(code),
});
