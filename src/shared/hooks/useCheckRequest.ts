"use client";

import { useEffect, useRef, useState } from "react";
import { useApiErrorHandler, type ErrorMessageMap } from "@/shared/api/errors";
import { isOutcomeUnknown, useAttemptKey } from "./useAttemptKey";

/** A learner is waiting on the button, so a check that takes longer is given up and can be pressed again. */
export const CHECK_TIMEOUT_MS = 10_000;

type Request = { signal: AbortSignal; idempotencyKey: string };

/**
 * One answer sent to be checked while its button waits. `scope` names the answer: pressing again with
 * the same answer resends the same key. Resolves to undefined after a failure, which is already shown,
 * and for a check that was cancelled or whose screen is gone, so a late reply changes nothing.
 */
export function useCheckRequest(scope: string, codeMessages?: ErrorMessageMap) {
  const attempt = useAttemptKey(scope, "answer");
  const showError = useApiErrorHandler();
  const [isChecking, setChecking] = useState(false);
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(), []);

  function cancel() {
    running.current?.abort();
    running.current = null;
    setChecking(false);
  }

  async function run<T>(send: (request: Request) => Promise<T>): Promise<T | undefined> {
    if (running.current) return undefined;
    const controller = new AbortController();
    running.current = controller;
    setChecking(true);
    try {
      const reply = await send({
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(CHECK_TIMEOUT_MS)]),
        idempotencyKey: attempt.current(),
      });
      if (controller.signal.aborted) return undefined;
      attempt.settle(true);
      return reply;
    } catch (error) {
      if (controller.signal.aborted) return undefined;
      attempt.settle(!isOutcomeUnknown(error));
      showError(error, codeMessages ? { codeMessages } : undefined);
      return undefined;
    } finally {
      if (running.current === controller) {
        running.current = null;
        setChecking(false);
      }
    }
  }

  return { isChecking, run, cancel };
}
