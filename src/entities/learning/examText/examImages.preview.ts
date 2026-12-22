"use client";

import { useSyncExternalStore } from "react";

/**
 * The sample's picture store: pasted pictures, already shrunk, kept in this browser so the editor,
 * the student's paper and the results all find them. The backend replaces it with uploaded files
 * that the tag's id names; nothing else changes. It stands in for the server, like the class sample
 * store, so switching sample accounts keeps it: the teacher pastes, the student sees.
 */
export type StoredExamImage = { dataUrl: string; width: number; height: number };

const STORAGE_KEY = "trellis.examImages";
const ID_LENGTH = 8;
const ID_RADIX = 36;
export const EXAM_IMAGE_SAVE_ERRORS = { FULL: "full" } as const;
export type ExamImageSaveError = (typeof EXAM_IMAGE_SAVE_ERRORS)[keyof typeof EXAM_IMAGE_SAVE_ERRORS];

const listeners = new Set<() => void>();
let cache: Record<string, StoredExamImage> | null = null;

function all(): Record<string, StoredExamImage> {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const stored: unknown = raw ? JSON.parse(raw) : {};
    cache = typeof stored === "object" && stored !== null ? (stored as Record<string, StoredExamImage>) : {};
  } catch {
    cache = {};
  }
  return cache;
}

function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_LENGTH));
  return Array.from(bytes, (byte) => (byte % ID_RADIX).toString(ID_RADIX)).join("");
}

export function saveExamImage(
  image: StoredExamImage,
): { ok: true; id: string } | { ok: false; error: ExamImageSaveError } {
  const id = newId();
  const next = { ...all(), [id]: image };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The browser's storage quota is a few megabytes; the real backend has no such limit.
    return { ok: false, error: EXAM_IMAGE_SAVE_ERRORS.FULL };
  }
  cache = next;
  for (const listener of listeners) listener();
  return { ok: true, id };
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The stored picture, `undefined` on the server and for an id this browser does not hold. */
export function useExamImage(id: string): StoredExamImage | undefined {
  return useSyncExternalStore(
    subscribe,
    () => all()[id],
    () => undefined,
  );
}
