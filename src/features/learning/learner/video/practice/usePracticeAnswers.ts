"use client";

import { useCallback, useEffect, useRef } from "react";
import { videoPracticeApi, type PracticeAnswerBody } from "@/entities/learning/videoStudy/videoStudy.api";
import { useRecordPracticeAnswer } from "@/entities/learning/videoStudy/videoStudy.queries";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { learnerKey } from "./learnerKey";
import { MOCK_PRACTICE_USER_ID } from "./mockLearner";

/**
 * Answers are sent this long after the last "Answer" press. A learner who presses twice, or
 * corrects a word and answers again, sends one request with the final answer.
 */
export const ANSWER_DEBOUNCE_MS = 800;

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

/**
 * Records answered exercises on the backend, for the learner's progress and lessons later. Only
 * answers are recorded (an exercise skipped or only revealed sends nothing). Pending answers are
 * kept per exercise, so answering two sentences quickly sends both, each with its last answer.
 */
export function usePracticeAnswers(context: {
  videoId: string;
  transcriptId: string | undefined;
  language: string;
}) {
  const record = useRecordPracticeAnswer();
  const pendingRef = useRef(new Map<string, PracticeAnswerBody>());

  const flush = useDebouncedCallback(() => {
    const pending = [...pendingRef.current.values()];
    pendingRef.current.clear();
    // A lost answer is not worth interrupting practice for; the next one is recorded normally.
    for (const body of pending) record.mutate(body);
  }, ANSWER_DEBOUNCE_MS);

  // Leaving the page cancels the debounce timer; answers still waiting for it are sent right away.
  useEffect(() => {
    const pending = pendingRef.current;
    return () => {
      for (const body of pending.values()) videoPracticeApi.recordAnswer(body).catch(() => undefined);
      pending.clear();
    };
  }, []);

  return useCallback(
    (answer: PracticeAnswer) => {
      if (!answer.answers.some((entry) => entry.trim().length > 0)) return;
      const key = `${answer.kind}:${answer.segment.startMs}`;
      pendingRef.current.set(key, {
        userId: MOCK_PRACTICE_USER_ID,
        learnerKey: learnerKey(),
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
      });
      flush();
    },
    [context.videoId, context.transcriptId, context.language, flush],
  );
}
