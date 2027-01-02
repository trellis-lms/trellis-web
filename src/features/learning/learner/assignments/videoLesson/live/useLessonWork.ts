"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useInvalidateReview, useInvalidateReviewProgress } from "@/entities/learning/review/review.queries";
import type { CheckAnswer } from "@/entities/learning/videoPractice/videoPractice.types";
import { videoLessonsApi } from "@/entities/videoLessons/videoLessons.api";
import { useInvalidateMyAssignments, videoLessonsKeys } from "@/entities/videoLessons/videoLessons.queries";
import type { MyLessonProgressDto, MyVideoAssignmentDto } from "@/entities/videoLessons/videoLessons.types";
import {
  LESSON_WORK_KINDS as KINDS,
  toAnswerBody,
  type LessonWork,
} from "@/entities/videoLessons/videoLessons.work";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { readPending, writePending } from "@/shared/lib/pendingStore";

const RETRY_MS = 5_000;
/** Named after the student too: classmates share an assignment, and may share a computer. */
const storageKey = (assignmentId: string, learnerId: string) =>
  `trellis.pendingLessonWork.${learnerId}.${assignmentId}`;

type Sent = { progress: MyLessonProgressDto; movesCards: boolean };

async function send(assignmentId: string, work: LessonWork): Promise<Sent> {
  if (work.kind === KINDS.WATCHED)
    return { progress: await videoLessonsApi.watched(assignmentId, work.cueIndex), movesCards: false };
  if (work.kind === KINDS.WORD) {
    const save = work.isSaved ? videoLessonsApi.saveWord : videoLessonsApi.removeWord;
    return { progress: await save(assignmentId, work.wordId), movesCards: true };
  }
  const answer = await videoLessonsApi.answer(assignmentId, work.cueIndex, toAnswerBody(work));
  return { progress: answer.progress, movesCards: answer.sentenceCardCreated };
}

/**
 * The student's work on its way to the server, one piece at a time and in the order it was done. It
 * stays in this browser until the server has it, so a lost connection or a reload sends it later.
 */
export function useLessonWork(assignmentId: string, learnerId: string, onRefused: (cause: unknown) => void) {
  const queryClient = useQueryClient(),
    invalidateReview = useInvalidateReview(),
    invalidateStreak = useInvalidateReviewProgress(),
    invalidateAssignments = useInvalidateMyAssignments();
  const key = storageKey(assignmentId, learnerId);
  const [pending, setPending] = useState<readonly LessonWork[]>(() => readPending<LessonWork>(key));
  const [isStuck, setStuck] = useState(false);
  const isSending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The store is read again each time: another tab may have added to the same list.
  function update(change: (items: LessonWork[]) => LessonWork[]) {
    const next = change(readPending<LessonWork>(key));
    writePending(key, next);
    setPending(next);
  }

  /** Puts what the server answered on screen. */
  function apply({ progress, movesCards }: Sent) {
    queryClient.setQueryData<MyVideoAssignmentDto>(videoLessonsKeys.mine(assignmentId), (current) =>
      current ? { ...current, progress } : current,
    );
    void (movesCards ? invalidateReview() : invalidateStreak());
    void invalidateAssignments();
  }

  /** A dictation is marked by the server, so it is sent at once and waited for, not queued. */
  const writeSentence =
    (cueIndex: number): CheckAnswer =>
    async (answer, { signal, idempotencyKey }) => {
      if (answer.kind !== "dictation") return null;
      const saved = await videoLessonsApi.answer(
        assignmentId,
        cueIndex,
        { clientAnswerId: idempotencyKey, kind: "DICTATION", typed: answer.typed },
        signal,
      );
      apply({ progress: saved.progress, movesCards: saved.sentenceCardCreated });
      return saved.grading ?? null;
    };

  async function flush() {
    clearTimeout(timer.current);
    if (isSending.current) return;
    isSending.current = true;
    try {
      for (let work = readPending<LessonWork>(key)[0]; work; work = readPending<LessonWork>(key)[0]) {
        const { id } = work;
        try {
          apply(await send(assignmentId, work));
        } catch (cause) {
          const isTemporary =
            isOutcomeUnknown(cause) || (ApiError.is(cause) && cause.status === HTTP_STATUS.TOO_MANY_REQUESTS);
          if (isTemporary) {
            setStuck(true);
            timer.current = setTimeout(() => void flush(), RETRY_MS);
            return;
          }
          // The session ended, not the work: it is sent when the student is signed in here again.
          if (ApiError.is(cause) && cause.status === HTTP_STATUS.UNAUTHORIZED) return;
          // Refused for good: sending it again changes nothing, and it must not hold back the rest.
          onRefused(cause);
        }
        update((items) => items.filter((item) => item.id !== id));
        setStuck(false);
      }
    } finally {
      isSending.current = false;
    }
  }

  // Work from before a reload, and from while the connection was gone, goes out when it is back.
  const resend = useEffectEvent(() => void flush());
  useEffect(() => {
    const onOnline = () => resend();
    resend();
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      clearTimeout(timer.current);
    };
  }, [key]);

  return {
    pending,
    /** The last send did not get through; a send merely under way is not worth a word. */
    isStuck,
    writeSentence,
    add: (work: LessonWork) => {
      update((items) => [...items, work]);
      void flush();
    },
  };
}
