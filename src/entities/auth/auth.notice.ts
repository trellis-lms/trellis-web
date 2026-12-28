"use client";

import { useSyncExternalStore } from "react";

/**
 * What happened to a session, kept for one screen to say it out loud. With single-session sign-in the
 * closed window explains itself on the sign-in page and the new one mentions the window it closed; a
 * sign-in that was not used says that the earlier one stands.
 * Kept in sessionStorage, so it belongs to this tab and is gone once read and dismissed.
 */
export const SESSION_NOTICES = {
  /** This window was closed because the account signed in somewhere else. */
  REPLACED: "replaced",
  /** This sign-in closed the account's session in another window or device. */
  REPLACED_OTHER: "replacedOther",
  /** A Google sign-in finished after the browser was signed in, and was not used. */
  KEPT: "kept",
  /** The backend ended this sign-in (expired or revoked). */
  ENDED: "ended",
} as const;
export type SessionNotice = (typeof SESSION_NOTICES)[keyof typeof SESSION_NOTICES];

const STORAGE_KEY = "trellis.sessionNotice";
const listeners = new Set<() => void>();
let current: SessionNotice | null = null;
let isRead = false;

function read(): SessionNotice | null {
  if (!isRead && typeof window !== "undefined") {
    isRead = true;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      current = toSessionNotice(raw);
    } catch {
      current = null;
    }
  }
  return current;
}

/** The notice a stored value names, or null for anything else. */
export const toSessionNotice = (raw: string | null): SessionNotice | null =>
  Object.values(SESSION_NOTICES).find((value) => value === raw) ?? null;

/** The pending notice, outside React: a timer checks it has not been taken by another reader. */
export const currentSessionNotice = (): SessionNotice | null => read();

export function setSessionNotice(next: SessionNotice | null): void {
  isRead = true;
  current = next;
  try {
    if (next) window.sessionStorage.setItem(STORAGE_KEY, next);
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the notice lasts until reload, which is all it is for.
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The pending notice; `null` on the server and until there is one. */
export function useSessionNotice(): SessionNotice | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
