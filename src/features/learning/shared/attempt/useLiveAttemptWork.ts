"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ATTEMPT_BATCH_MAX,
  ATTEMPT_CLOSED_CODES,
  AUTOSAVE_DELAY_MS,
  RETRY_DELAY_MS,
} from "@/entities/examAttempts/examAttempts.constants";
import {
  isAnswered,
  questionTypesOf,
  toAnswerResponse,
  toRuntimeResponse,
} from "@/entities/examAttempts/examAttempts.paper";
import { useHandIn, useSaveAnswers } from "@/entities/examAttempts/examAttempts.queries";
import type { AnswerRequest, AttemptReceipt, AttemptView } from "@/entities/examAttempts/examAttempts.types";
import type { RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { ApiError } from "@/shared/api/apiError";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { HTTP_STATUS } from "@/shared/constants/http";

export const SAVE_PHASES = {
  IDLE: "idle",
  SAVING: "saving",
  SAVED: "saved",
  /** The last save did not reach the server; it is tried again by itself. */
  RETRYING: "retrying",
  /** The server refused for good; the error says why. */
  FAILED: "failed",
} as const;
export type SavePhase = (typeof SAVE_PHASES)[keyof typeof SAVE_PHASES];

/** What `handIn` resolves with when the server already ended the paper: the page reads it again. */
export const PAPER_CLOSED = "closed";

/** No answer, a server fault or the rate limit: the same save can simply be sent again. */
const isRetryable = (error: unknown) =>
  isOutcomeUnknown(error) || (ApiError.is(error) && error.status === HTTP_STATUS.TOO_MANY_REQUESTS);

/**
 * The answers of one running attempt on the server. Each answer is saved on its own with the
 * version it was based on, about a second after the last change (text: once typing stops). An
 * answer the server holds a newer value of (another tab, another device) comes back `stale`: the
 * newer value replaces the local one and the question gets a note. `onOver` runs when the server
 * says the paper takes no more writes, so the page can read it again.
 */
export function useLiveAttemptWork(view: AttemptView, onOver: () => void) {
  const saveAnswers = useSaveAnswers();
  const handInAttempt = useHandIn();
  // The paper does not change while it runs; read the types once.
  const [types] = useState(() => questionTypesOf(view));
  const [responses, setResponses] = useState<RuntimeResponse[]>(() => {
    const saved = new Map(view.answers.map((answer) => [answer.questionRevisionId, answer.response]));
    return [...types].map(([id, type]) => toRuntimeResponse(id, type, saved.get(id)));
  });
  const [phase, setPhase] = useState<SavePhase>(SAVE_PHASES.IDLE);
  const [error, setErrorState] = useState<unknown>(null);
  // Read right after a hand-in resolves, before the render that carries `error`.
  const errorRef = useRef<unknown>(null);
  const setError = (next: unknown) => {
    errorRef.current = next;
    setErrorState(next);
  };
  const [replacedIds, setReplacedIds] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [dirtyCount, setDirtyCount] = useState(0);

  // What the timer and the requests read: a render's own values are stale by the time they run.
  const latest = useRef(responses);
  const versions = useRef(new Map(view.answers.map((a) => [a.questionRevisionId, a.version ?? 0])));
  const dirty = useRef(new Set<string>());
  const inFlight = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closed = useRef(false);

  // Leaving the page inside the app sends what the autosave timer still held.
  const sendRest = useEffectEvent(() => void flush());
  useEffect(() => () => sendRest(), []);
  const unsaved = dirtyCount > 0 || phase === SAVE_PHASES.SAVING || phase === SAVE_PHASES.RETRYING;
  // Closing or reloading the tab is outside React, and would drop what is not saved yet.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const markDirty = (ids: Iterable<string>) => {
    for (const id of ids) dirty.current.add(id);
    setDirtyCount(dirty.current.size);
  };
  const schedule = (delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  };
  const requestFor = (id: string): AnswerRequest[] => {
    const type = types.get(id),
      response = latest.current.find((r) => r.revisionId === id);
    return type && response
      ? [
          {
            questionRevisionId: id,
            response: toAnswerResponse(type, response),
            baseVersion: versions.current.get(id) ?? 0,
          },
        ]
      : [];
  };
  const fail = (cause: unknown, ids: readonly string[]) => {
    markDirty(ids);
    if (isRetryable(cause)) {
      setPhase(SAVE_PHASES.RETRYING);
      schedule(RETRY_DELAY_MS);
      return;
    }
    setError(cause);
    setPhase(SAVE_PHASES.FAILED);
    if (ApiError.is(cause) && ATTEMPT_CLOSED_CODES.includes(cause.code)) {
      closed.current = true;
      onOver();
    }
  };

  /** Resolves true when the batch was saved (stale answers included). */
  async function send(): Promise<boolean> {
    const ids = [...dirty.current].slice(0, ATTEMPT_BATCH_MAX);
    if (!ids.length || closed.current) return false;
    for (const id of ids) dirty.current.delete(id);
    setDirtyCount(dirty.current.size);
    // A retry is not good news yet: the failure stays on screen until a save gets through.
    setPhase((current) => (current === SAVE_PHASES.RETRYING ? current : SAVE_PHASES.SAVING));
    setError(null);
    try {
      const result = await saveAnswers.mutateAsync({ attemptId: view.id, answers: ids.flatMap(requestFor) });
      const replaced: string[] = [];
      for (const item of result.items) {
        const id = item.questionRevisionId;
        versions.current.set(id, item.version ?? 0);
        const type = types.get(id);
        if (!item.stale || !type) continue;
        // The server keeps a newer answer than the one this page started from: show that one.
        replaced.push(id);
        dirty.current.delete(id);
        latest.current = latest.current.map((r) =>
          r.revisionId === id ? toRuntimeResponse(id, type, item.response) : r,
        );
      }
      if (replaced.length) {
        setResponses(latest.current);
        setReplacedIds((current) => new Set([...current, ...replaced]));
      }
      setDirtyCount(dirty.current.size);
      setPhase(SAVE_PHASES.SAVED);
      return true;
    } catch (cause) {
      fail(cause, ids);
      return false;
    }
  }

  /** Sends what changed; a call while a save is on its way waits for it and sends the rest after. */
  async function flush(): Promise<void> {
    clearTimeout(timer.current);
    // Whatever changed meanwhile is sent once the save on its way is back.
    while (inFlight.current) await inFlight.current;
    if (!dirty.current.size) return;
    const run = send().finally(() => {
      inFlight.current = null;
    });
    inFlight.current = run;
    const ok = await run;
    // More may have changed while that save was on its way.
    if (ok && dirty.current.size && !closed.current) schedule(AUTOSAVE_DELAY_MS);
  }

  function change(value: RuntimeResponse) {
    if (closed.current) return;
    latest.current = latest.current.map((r) => (r.revisionId === value.revisionId ? value : r));
    setResponses(latest.current);
    if (replacedIds.has(value.revisionId)) {
      const next = new Set(replacedIds);
      next.delete(value.revisionId);
      setReplacedIds(next);
    }
    markDirty([value.revisionId]);
    schedule(AUTOSAVE_DELAY_MS);
  }

  /**
   * Hands in with what is still unsaved; at the deadline the server counts it as the clock's. Resolves with the receipt, `PAPER_CLOSED` when the server
   * had already ended it, or null when it did not go through.
   */
  async function handIn(): Promise<AttemptReceipt | typeof PAPER_CLOSED | null> {
    clearTimeout(timer.current);
    setBusy(true);
    try {
      if (inFlight.current) await inFlight.current;
      // The hand-in carries at most one batch; anything beyond it is saved first.
      while (dirty.current.size > ATTEMPT_BATCH_MAX && !closed.current) if (!(await send())) return null;
      const ids = [...dirty.current];
      try {
        const receipt = await handInAttempt.mutateAsync({
          attemptId: view.id,
          answers: ids.flatMap(requestFor),
        });
        closed.current = true;
        dirty.current.clear();
        setDirtyCount(0);
        return receipt;
      } catch (cause) {
        setError(cause);
        setPhase(SAVE_PHASES.FAILED);
        if (ApiError.is(cause) && ATTEMPT_CLOSED_CODES.includes(cause.code)) {
          closed.current = true;
          onOver();
          return PAPER_CLOSED;
        }
        return null;
      }
    } finally {
      setBusy(false);
    }
  }

  /** After a device conflict is gone: sends what this page still holds. */
  function resume() {
    setError(null);
    setPhase(SAVE_PHASES.IDLE);
    void flush();
  }

  const answeredIds = new Set(
    responses
      .filter((r) => {
        const type = types.get(r.revisionId);
        return type !== undefined && isAnswered(type, r);
      })
      .map((r) => r.revisionId),
  );
  return {
    responses,
    answeredIds,
    answered: answeredIds.size,
    replacedIds,
    phase,
    error,
    lastError: () => errorRef.current,
    resume,
    unsaved,
    busy,
    change,
    save: () => void flush(),
    handIn,
  };
}
