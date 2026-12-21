import { useSyncExternalStore } from "react";

let current: string | undefined;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

/**
 * Sets the name and returns the way to clear it. The clear only acts while the value is still the
 * one this call set, so a page that mounts before the previous one unmounts is never wiped.
 */
export function setTrailName(name: string): () => void {
  current = name;
  emit();
  return () => {
    if (current === name) {
      current = undefined;
      emit();
    }
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTrailName(): string | undefined {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined,
  );
}
