"use client";

import { useSyncExternalStore } from "react";
import { getQueryClient } from "@/shared/api/queryClient";
import { configureAuth } from "@/shared/api/http";
import { authApi } from "./auth.api";
import { REFRESHABLE_AUTH_CODES } from "./auth.constants";
import type { AuthTokens } from "./auth.types";

/**
 * The token half of auth state, and the only module that knows tokens are persisted, and where.
 * The user half is server state and lives in the React Query cache (`authKeys.me()`).
 *
 * Tokens in localStorage are readable by any script on the page. That is acceptable for the
 * template's mock backend only; with a real backend move the refresh token to an httpOnly
 * cookie (see AGENTS.md "Auth").
 */
const STORAGE_KEY = "trellis.session";

type SessionSnapshot = {
  tokens: AuthTokens | null;
  /** False until storage has been read in the browser, so guards do not redirect too early. */
  hydrated: boolean;
};

const SERVER_SNAPSHOT: SessionSnapshot = { tokens: null, hydrated: false };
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

function readStorage(): AuthTokens | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthTokens) : null;
  } catch {
    return null;
  }
}

export function setTokens(tokens: AuthTokens | null): void {
  try {
    if (tokens) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the session lasts until the tab closes.
  }
  if (tokens === null) getQueryClient().removeQueries();
  emit({ tokens, hydrated: true });
}

export function getTokens(): AuthTokens | null {
  return snapshot.tokens;
}

if (typeof window !== "undefined") {
  snapshot = { tokens: readStorage(), hydrated: true };
  // Another tab signing in or out rewrites the same key.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      getQueryClient().removeQueries();
      emit({ tokens: readStorage(), hydrated: true });
    }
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
  getToken: () => snapshot.tokens?.accessToken ?? null,
  isRefreshable: (code) => REFRESHABLE_AUTH_CODES.includes(code),
  refresh: async () => {
    const refreshToken = snapshot.tokens?.refreshToken;
    if (!refreshToken) throw new Error("No refresh token");
    const tokens = await authApi.refresh(refreshToken);
    setTokens(tokens);
    return tokens.accessToken;
  },
  // Clearing the tokens is enough: RequireAuth sees the session end and sends the user to the
  // login page with a redirect back, and public pages simply render signed out.
  onSessionEnd: () => setTokens(null),
});
