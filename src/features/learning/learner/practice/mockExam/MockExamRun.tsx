"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { mockDrafts } from "@/entities/learning/selfStudy/mockExam.draft";
import {
  MOCK_EXAM_ERRORS,
  MOCK_EXAM_ERROR_MESSAGES,
  MOCK_SAVE_DELAY_MS,
} from "@/entities/learning/selfStudy/mockExam.constants";
import {
  isAnswered,
  responsesOf,
  toAnswersBody,
  toPaperQuestion,
} from "@/entities/learning/selfStudy/mockExam.mappers";
import { useSaveMockAnswers, useSubmitMockExam } from "@/entities/learning/selfStudy/mockExam.queries";
import type { MockExam } from "@/entities/learning/selfStudy/mockExam.types";
import {
  ExamPaperView,
  SAVE_TONES,
  type PaperWork,
} from "@/features/learning/shared/assessment/ExamPaperView";
import { ApiError } from "@/shared/api/apiError";
import { useApiErrorHandler } from "@/shared/api/errors";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";

const TICK_MS = 1_000;
/** How often a save or hand-in that did not reach the server is tried again. */
const RETRY_MS = 5_000;

/** The open paper, over the whole screen. Answers are kept locally until the server has them. */
export function MockExamRun({
  setId,
  title,
  exam,
  fetchedAt,
  onLeave,
  onClosed,
}: {
  setId: string;
  title: string;
  exam: MockExam;
  /** When the server said how much time is left. */
  fetchedAt: number;
  onLeave: () => void;
  /** The server closed the exam: read it again for its result. */
  onClosed: () => void;
}) {
  const t = useTranslations("selfStudy.mock");
  const showError = useApiErrorHandler();
  const save = useSaveMockAnswers(setId, exam.id);
  const submit = useSubmitMockExam(setId, exam.id);
  const [draft] = useState(() => mockDrafts.read(exam.id));
  const [responses, setResponses] = useState<RuntimeResponse[]>(() => {
    const kept = new Map(draft?.map((response) => [response.revisionId, response]));
    return responsesOf(exam).map((response) => kept.get(response.revisionId) ?? response);
  });
  const latest = useRef(responses);
  const endsAt =
    exam.remainingSeconds === undefined || exam.remainingSeconds === null
      ? null
      : fetchedAt + exam.remainingSeconds * TICK_MS;
  const [now, setNow] = useState(fetchedAt);
  const handedIn = useRef<number | null>(null);
  const remaining = endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / TICK_MS));
  const dialog = useRef<HTMLDialogElement>(null);

  const failed = (error: unknown) => {
    if (ApiError.is(error, MOCK_EXAM_ERRORS.CLOSED)) {
      mockDrafts.clear(exam.id);
      return onClosed();
    }
    showError(error, { codeMessages: MOCK_EXAM_ERROR_MESSAGES, fallback: "selfStudy.mock.submitFailed" });
  };

  function push() {
    const sent = latest.current;
    save.mutate(toAnswersBody(sent), {
      onSuccess: () => {
        if (latest.current === sent) mockDrafts.clear(exam.id);
      },
      onError: (error) => {
        if (ApiError.is(error, MOCK_EXAM_ERRORS.CLOSED)) failed(error);
      },
    });
  }
  const pushSoon = useDebouncedCallback(push, MOCK_SAVE_DELAY_MS);

  function handIn() {
    pushSoon.cancel();
    handedIn.current = Date.now();
    submit.mutate(toAnswersBody(latest.current), {
      onSuccess: () => mockDrafts.clear(exam.id),
      onError: failed,
    });
  }

  function change(value: RuntimeResponse) {
    const next = latest.current.map((item) => (item.revisionId === value.revisionId ? value : item));
    latest.current = next;
    setResponses(next);
    mockDrafts.write(exam.id, next);
    pushSoon();
  }

  // The clock and the network are outside React: tick, hand in at zero, and retry what did not arrive.
  const tick = useRef(() => {});
  useEffect(() => {
    tick.current = () => {
      const at = Date.now();
      setNow(at);
      const isRetryDue = handedIn.current === null || at - handedIn.current >= RETRY_MS;
      if (endsAt !== null && at >= endsAt && !submit.isPending && !submit.isSuccess && isRetryDue) handIn();
      else if (save.isError && at - save.submittedAt >= RETRY_MS) push();
    };
  });
  useEffect(() => {
    dialog.current?.showModal();
    // Answers left from before a reload reach the server again.
    if (draft) push();
    const timer = window.setInterval(() => tick.current(), TICK_MS);
    return () => window.clearInterval(timer);
    // Runs once for this exam; `tick` carries what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answeredIds = new Set(responses.filter(isAnswered).map((response) => response.revisionId));
  const isFailing = save.isError || submit.isError;
  const work: PaperWork = {
    responses,
    answered: answeredIds.size,
    answeredIds,
    busy: submit.isPending || submit.isSuccess || remaining === 0,
    status: {
      text: isFailing ? t("status.failed") : save.isPending ? t("status.saving") : t("status.saved"),
      tone: isFailing ? SAVE_TONES.ERROR : SAVE_TONES.MUTED,
      isFailing,
    },
    change,
    save: push,
  };

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-canvas p-0 text-fg"
      onCancel={(event) => {
        event.preventDefault();
        onLeave();
      }}
    >
      <ExamPaperView
        title={title}
        subtitle={t("title")}
        questions={exam.questions.map(toPaperQuestion)}
        work={work}
        remaining={remaining}
        leaveCount={0}
        requireFullScreen={false}
        flagScope={`mock-${exam.id}`}
        notice={remaining === 0 ? t("timeUp") : undefined}
        onHandIn={handIn}
        onLeave={onLeave}
      />
    </dialog>
  );
}
