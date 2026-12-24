"use client";

import { useSyncExternalStore } from "react";
import { PHONE_QUERY, TOAST_POSITIONS } from "@/shared/constants/toast";

const subscribe = (listener: () => void) => {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

export function useToastPosition() {
  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(PHONE_QUERY).matches ? TOAST_POSITIONS.PHONE : TOAST_POSITIONS.DEFAULT),
    () => TOAST_POSITIONS.DEFAULT,
  );
}
