"use client";

import { useSyncExternalStore } from "react";

/**
 * The address a code was just mailed to, so the code page does not ask for it again. Kept in
 * sessionStorage rather than the URL: it belongs to this tab and stays out of history and logs.
 */
const STORAGE_KEY = "trellis.codeEmail";

export function carryEmail(email: string): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, email);
  } catch {
    // Storage blocked: the code page asks for the address.
  }
}

export function forgetCarriedEmail(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was recorded.
  }
}

function read(): string {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Read once per render: nothing changes it while the code page is open. */
const subscribe = () => () => {};

/** Empty on the server and when nothing was carried. */
export function useCarriedEmail(): string {
  return useSyncExternalStore(subscribe, read, () => "");
}
