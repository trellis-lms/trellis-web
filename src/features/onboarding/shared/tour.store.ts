import { useSyncExternalStore } from "react";
import type { StartGuideRole } from "@/entities/instructor/model/startGuide.preview";
import type { TourStepId } from "./onboarding.constants";

export type TourState = {
  role: StartGuideRole;
  /** Unset until the first move: the tour then starts at the first step its data allows. */
  stepId: TourStepId | null;
  /** Steps whose control turned out not to be on the page. */
  missing: readonly TourStepId[];
};

// Outside the shell on purpose: a step on another area's page remounts the shell, and the tour goes on.
let current: TourState | null = null;
const listeners = new Set<() => void>();

function set(next: TourState | null): void {
  current = next;
  listeners.forEach((listener) => listener());
}

export function startTour(role: StartGuideRole, stepId: TourStepId | null = null): void {
  set({ role, stepId, missing: [] });
}

export function moveTour(stepId: TourStepId): void {
  if (current) set({ ...current, stepId });
}

export function skipMissingStep(stepId: TourStepId): void {
  if (current) set({ ...current, stepId, missing: [...current.missing, stepId] });
}

export function endTour(): void {
  set(null);
}

let owner: string | undefined;

/** A tour left running belongs to the account that started it: another one signing in ends it. */
export function claimTour(userId: string): void {
  if (owner && owner !== userId) endTour();
  owner = userId;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTour(): TourState | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
