"use client";

import { useSyncExternalStore } from "react";
import { hasVoice, subscribeToVoices } from "@/shared/lib/speech";

/** Whether the browser can read the language aloud. */
export function useHasVoice(language: string): boolean {
  return useSyncExternalStore(
    subscribeToVoices,
    () => hasVoice(language),
    () => false,
  );
}
