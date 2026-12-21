"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import type { PracticeAnswerBody } from "@/entities/learning/videoStudy/videoStudy.api";
import { videoPracticeHistoryApi } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import { PRACTICE_SEND_ATTEMPTS } from "@/entities/learning/videoStudy/practice/videoPractice.constants";
import { videoPracticeKeys } from "@/entities/learning/videoStudy/practice/videoPractice.queries";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { randomId } from "@/shared/lib/id";

/**
 * Answers are sent this long after the last "Answer" press. A learner who presses twice, or
 * corrects a word and answers again, sends one request with the final answer.
 */
export const ANSWER_DEBOUNCE_MS = 800;

const KEY_PREFIX = "answer-";

export type PracticeAnswer = {
  kind: PracticeAnswerBody["kind"];
  segment: TranscriptSegment;
  /** What the learner gave: the typed words, the typed sentence, or the rating. */
  answers: string[];
  correctCount: number;
  totalCount: number;
  /** 0..100. */
  score: number;
};

/** An answer waiting to be sent; its key is minted once and travels with every send of it. */
type PendingAnswer = { body: PracticeAnswerBody; key: string; attempts: number };

/**
 * Records answered exercises on the backend, for the learner's history, progress and lessons. Only
 * answers are recorded (an exercise skipped or only revealed sends nothing). Pending answers are
 * kept per exercise, so answering two sentences quickly sends both, each with its last answer.
 *
 * Each answer carries its own `Idempotency-Key`: a resend of the same answer (a retry after no
 * reply, or the flush when the page is left) is stored once, while a corrected answer is a new one.
 */
export function usePracticeAnswers(context: {
  videoId: string;
  transcriptId: string | undefined;
  language: string;
}) {
  const queryClient = useQueryClient();
  const pendingRef = useRef(new Map<string, PendingAnswer>());
  const hasLeftRef = useRef(false);
  // Set once the debounced flush exists: a retry needs it, and it needs `send`.
  const retryRef = useRef<() => void>(() => undefined);

  const send = useCallback(
    (slot: string, answer: PendingAnswer, keepalive: boolean) => {
      videoPracticeHistoryApi
        .record(answer.body, answer.key, keepalive)
        .then(() => queryClient.invalidateQueries({ queryKey: videoPracticeKeys.all }))
        .catch((error: unknown) => {
          // A lost answer is not worth interrupting practice for. Only an unknown outcome is tried
          // again, with the same key, and never over a newer answer of the same exercise.
          const next = answer.attempts + 1;
          if (hasLeftRef.current || !isOutcomeUnknown(error) || next >= PRACTICE_SEND_ATTEMPTS) return;
          if (pendingRef.current.has(slot)) return;
          pendingRef.current.set(slot, { ...answer, attempts: next });
          retryRef.current();
        });
    },
    [queryClient],
  );

  const flush = useDebouncedCallback(() => {
    const pending = [...pendingRef.current.entries()];
    pendingRef.current.clear();
    for (const [slot, answer] of pending) send(slot, answer, false);
  }, ANSWER_DEBOUNCE_MS);

  // Leaving the page cancels the debounce timer; answers still waiting for it are sent right away.
  useEffect(() => {
    const pending = pendingRef.current;
    hasLeftRef.current = false;
    retryRef.current = flush;
    return () => {
      hasLeftRef.current = true;
      for (const [slot, answer] of pending) send(slot, answer, true);
      pending.clear();
    };
  }, [send, flush]);

  return useCallback(
    (answer: PracticeAnswer) => {
      if (!answer.answers.some((entry) => entry.trim().length > 0)) return;
      const slot = `${answer.kind}:${answer.segment.startMs}`;
      pendingRef.current.set(slot, {
        key: randomId(KEY_PREFIX),
        attempts: 0,
        body: {
          videoId: context.videoId,
          transcriptId: context.transcriptId,
          language: context.language,
          kind: answer.kind,
          segmentStartMs: answer.segment.startMs,
          segmentEndMs: answer.segment.endMs,
          sentence: answer.segment.text,
          answers: answer.answers,
          correctCount: answer.correctCount,
          totalCount: answer.totalCount,
          score: answer.score,
        },
      });
      flush();
    },
    [context.videoId, context.transcriptId, context.language, flush],
  );
}
