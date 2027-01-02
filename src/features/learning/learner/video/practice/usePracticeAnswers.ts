"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { useInvalidateReview, useInvalidateReviewProgress } from "@/entities/learning/review/review.queries";
import type {
  PracticeAnswerBody,
  PracticeAnswerResponse,
} from "@/entities/learning/videoStudy/videoStudy.api";
import { PRACTICE_CONTEXTS } from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  practiceAnswerBody,
  typedFields,
  type selfRatedFields,
} from "@/entities/learning/videoStudy/practice/videoPractice.utils";
import type { CheckAnswer } from "@/entities/learning/videoPractice/videoPractice.types";
import { videoPracticeHistoryApi } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import { PRACTICE_SEND_ATTEMPTS } from "@/entities/learning/videoStudy/practice/videoPractice.constants";
import { videoPracticeKeys } from "@/entities/learning/videoStudy/practice/videoPractice.queries";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { useLatest } from "@/shared/hooks/useLatest";
import { randomId } from "@/shared/lib/id";

/**
 * Answers are sent this long after the last "Answer" press. A learner who presses twice, or
 * corrects a word and answers again, sends one request with the final answer.
 */
export const ANSWER_DEBOUNCE_MS = 800;

const KEY_PREFIX = "answer-";

export type PracticeAnswer = {
  /** What the exercise result puts on the wire: the kind and the self-rating. */
  fields: NonNullable<ReturnType<typeof selfRatedFields>>;
  segment: TranscriptSegment;
  /** The sentence's translation, kept on a sentence card the answer may make. */
  translation: string;
};

/** An answer waiting to be sent; its key is minted once and travels with every send of it. */
type PendingAnswer = { body: PracticeAnswerBody; key: string; attempts: number };

/**
 * Records answered exercises on the backend, for the learner's history, progress and lessons. A typed
 * answer is sent at once and waited for; a self-rated one is sent in the background. Only
 * answers are recorded (an exercise skipped or only revealed sends nothing). Pending answers are
 * kept per exercise, so answering two sentences quickly sends both, each with its last answer.
 *
 * Each answer carries its own `Idempotency-Key`: a resend of the same answer (a retry after no
 * reply, or the flush when the page is left) is stored once, while a corrected answer is a new one.
 */
export function usePracticeAnswers(context: {
  videoId: string;
  videoTitle: string;
  transcriptId: string | undefined;
  language: string;
  /** Called when a missed sentence has just become a review card. */
  onSentenceCard?: () => void;
}) {
  const queryClient = useQueryClient();
  const invalidateReview = useInvalidateReview();
  const invalidateProgress = useInvalidateReviewProgress();
  const onCardRef = useLatest(context.onSentenceCard);
  const pendingRef = useRef(new Map<string, PendingAnswer>());
  const hasLeftRef = useRef(false);
  // Set once the debounced flush exists: a retry needs it, and it needs `send`.
  const retryRef = useRef<() => void>(() => undefined);

  const stored = useCallback(
    (saved: PracticeAnswerResponse) => {
      void queryClient.invalidateQueries({ queryKey: videoPracticeKeys.all });
      void invalidateProgress();
      if (!saved.sentenceCard?.created) return;
      void invalidateReview();
      onCardRef.current?.();
    },
    [queryClient, invalidateReview, invalidateProgress, onCardRef],
  );

  const send = useCallback(
    (slot: string, answer: PendingAnswer, keepalive: boolean) => {
      videoPracticeHistoryApi
        .record(answer.body, answer.key, { keepalive })
        .then(stored)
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
    [stored],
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

  const lineOf = (segment: TranscriptSegment, translation: string) => ({
    videoId: context.videoId,
    videoTitle: context.videoTitle,
    transcriptId: context.transcriptId,
    language: context.language,
    text: segment.text,
    startMs: segment.startMs,
    endMs: segment.endMs,
    translation,
  });

  function record({ fields, segment, translation }: PracticeAnswer) {
    pendingRef.current.set(`${fields.kind}:${segment.startMs}`, {
      key: randomId(KEY_PREFIX),
      attempts: 0,
      body: practiceAnswerBody(lineOf(segment, translation), fields, PRACTICE_CONTEXTS.SELF_STUDY),
    });
    flush();
  }

  /** The checker of one sentence's typed answers. */
  const checkerFor =
    (segment: TranscriptSegment, translation: string): CheckAnswer =>
    async (answer, { signal, idempotencyKey }) => {
      const body = practiceAnswerBody(
        lineOf(segment, translation),
        typedFields(answer),
        PRACTICE_CONTEXTS.SELF_STUDY,
      );
      const saved = await videoPracticeHistoryApi.record(body, idempotencyKey, { signal });
      stored(saved);
      return saved.grading;
    };

  return { record, checkerFor };
}
