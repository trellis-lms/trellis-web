"use client";

import { useSyncExternalStore } from "react";
import { isSpeechSupported } from "@/shared/lib/speech";

const subscribe = () => () => {};

/** Whether this browser can speak. False on the server and while hydrating, so the markup matches. */
export function useSpeechSupport(): boolean {
  return useSyncExternalStore(subscribe, isSpeechSupported, () => false);
}
