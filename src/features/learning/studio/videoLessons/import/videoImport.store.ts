"use client";

import { useSyncExternalStore } from "react";
import type { LookupFailure } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";

export const IMPORT_SOURCES = { LINK: "link", UPLOAD: "upload" } as const;
/** In the order they run. Each value is also an i18n key segment. */
export const IMPORT_STEPS = { FIND: "find", CAPTIONS: "captions", SPLIT: "split" } as const;
export type ImportStep = (typeof IMPORT_STEPS)[keyof typeof IMPORT_STEPS];
export const IMPORT_STEP_ORDER: readonly ImportStep[] = Object.values(IMPORT_STEPS);

export type ImportSource =
  | { kind: typeof IMPORT_SOURCES.LINK; videoId: string; language: string }
  | {
      kind: typeof IMPORT_SOURCES.UPLOAD;
      fileName: string;
      language: string;
      cues: TranscriptSegment[] | undefined;
    };
export type ImportFailure = { reason: LookupFailure; languages: readonly string[] };
export type VideoImport = { source: ImportSource; step: ImportStep; failure?: ImportFailure };

/*
 * Outside React on purpose: the teacher may leave the page while a video is being prepared, and the
 * work has to outlive it. A reload drops it, as a job on a server would not.
 */
let current: VideoImport | null = null;
const listeners = new Set<() => void>();

function set(next: VideoImport | null) {
  current = next;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const videoImport = {
  start: (source: ImportSource) => set({ source, step: IMPORT_STEPS.FIND }),
  moveTo: (step: ImportStep) => {
    if (current) set({ ...current, step });
  },
  fail: (failure: ImportFailure) => {
    if (current) set({ ...current, failure });
  },
  clear: () => set(null),
};

export function useVideoImport(): VideoImport | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
