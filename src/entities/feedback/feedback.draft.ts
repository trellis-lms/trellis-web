"use client";

import { useSyncExternalStore } from "react";
import { randomId } from "@/shared/lib/id";
import { FEEDBACK_KINDS } from "./feedback.constants";
import type { FeedbackKind, SendFeedbackRequest } from "./feedback.types";

/**
 * What a person has written and not yet sent. Held outside the dialog so that closing it, or a send
 * that fails, loses nothing; in memory only, and only for the account that wrote it.
 */
export type FeedbackDraft = {
  kind: FeedbackKind;
  message: string;
  withPage: boolean;
};

const EMPTY: FeedbackDraft = { kind: FEEDBACK_KINDS.PROBLEM, message: "", withPage: true };

let owner: string | undefined;
let draft = EMPTY;
/** The key of the send whose outcome is unknown, with the request it was made for. */
let attempt: { request: string; key: string } | undefined;
const listeners = new Set<() => void>();

function set(next: FeedbackDraft) {
  draft = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFeedbackDraft(userId: string | undefined) {
  const current = useSyncExternalStore(
    subscribe,
    () => draft,
    () => EMPTY,
  );
  return {
    draft: owner === userId ? current : EMPTY,
    change: (changes: Partial<FeedbackDraft>) => {
      const base = owner === userId ? draft : EMPTY;
      if (owner !== userId) attempt = undefined;
      owner = userId;
      set({ ...base, ...changes });
    },
  };
}

/** The same request sent again reuses the key, so the server makes one item of it. */
export function feedbackAttemptKey(request: SendFeedbackRequest): string {
  const sent = JSON.stringify([owner, request]);
  if (attempt?.request !== sent) attempt = { request: sent, key: randomId("feedback-") };
  return attempt.key;
}

export function dropFeedbackAttempt() {
  attempt = undefined;
}

export function clearFeedbackDraft() {
  attempt = undefined;
  set(EMPTY);
}
