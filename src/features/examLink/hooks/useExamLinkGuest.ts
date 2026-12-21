"use client";
import { useSyncExternalStore } from "react";
import {
  EXAM_LINK_GUEST_ID_PREFIX,
  EXAM_LINK_GUEST_STORAGE_PREFIX,
} from "@/entities/learning/assessment/examLink.constants";
import type { ExamLinkGuest } from "@/entities/learning/assessment/examLink.types";
import { randomId } from "@/shared/lib/id";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; guest: ExamLinkGuest | null }>();
const key = (code: string) => `${EXAM_LINK_GUEST_STORAGE_PREFIX}${code}`;

function parse(raw: string | null): ExamLinkGuest | null {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (
      typeof value === "object" &&
      value !== null &&
      "id" in value &&
      "name" in value &&
      "email" in value &&
      typeof value.id === "string" &&
      typeof value.name === "string" &&
      typeof value.email === "string"
    )
      return { id: value.id, name: value.name, email: value.email };
  } catch {
    // A corrupt record is the same as none: the guest enters their name again.
  }
  return null;
}
function read(code: string): ExamLinkGuest | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key(code));
  } catch {
    // Blocked storage: the guest cannot be remembered on this device.
  }
  // useSyncExternalStore needs the same object while the stored text is unchanged.
  const hit = cache.get(code);
  if (hit && hit.raw === raw) return hit.guest;
  const guest = parse(raw);
  cache.set(code, { raw, guest });
  return guest;
}
/** Remembers the guest of this link on this device, with a fresh id the first time. */
export function rememberExamLinkGuest(code: string, entry: { name: string; email: string }): ExamLinkGuest {
  const guest: ExamLinkGuest = {
    id: read(code)?.id ?? randomId(EXAM_LINK_GUEST_ID_PREFIX),
    name: entry.name.trim(),
    email: entry.email.trim(),
  };
  try {
    window.localStorage.setItem(key(code), JSON.stringify(guest));
  } catch {
    // The paper still works for this page view.
  }
  for (const listener of listeners) listener();
  return guest;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
export function useExamLinkGuest(code: string): ExamLinkGuest | null {
  return useSyncExternalStore(
    subscribe,
    () => read(code),
    () => null,
  );
}
