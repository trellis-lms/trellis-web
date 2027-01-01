"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useStartMockExam, useMockExam } from "@/entities/learning/selfStudy/mockExam.queries";
import {
  MOCK_ATTEMPT_ID_PREFIX,
  MOCK_EXAM_ERROR_MESSAGES,
} from "@/entities/learning/selfStudy/mockExam.constants";
import type { MockExamSettings } from "@/entities/learning/selfStudy/mockExam.types";
import { getApiErrorMessage, useApiErrorHandler } from "@/shared/api/errors";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { MockExamResult } from "./MockExamResult";
import { MockExamRun } from "./MockExamRun";
import { MockExamStart } from "./MockExamStart";
import { readMockLocation, writeMockLocation } from "./mockLocation";

/** Mock exams of one saved set: settings and history, the open paper, or a marked one. */
export function MockExamPanel({
  setId,
  title,
  total,
  wrong,
}: {
  setId: string;
  title: string;
  /** Questions of the saved set, and how many were missed on their latest turn. */
  total: number;
  wrong: number;
}) {
  const t = useTranslations("selfStudy.mock"),
    tRoot = useTranslations(),
    tCommon = useTranslations("common.actions");
  const [examId, setExamId] = useState<string | null>(() => readMockLocation().examId);
  const exam = useMockExam(setId, examId);
  const start = useStartMockExam(setId);
  const showError = useApiErrorHandler();
  const attempt = useAttemptKey(`${setId}:mock-exam`, MOCK_ATTEMPT_ID_PREFIX);

  function open(id: string | null) {
    setExamId(id);
    writeMockLocation(true, id);
  }

  function begin(settings: MockExamSettings) {
    start.mutate(
      { ...settings, clientAttemptId: attempt.current() },
      {
        onSuccess: (view) => {
          attempt.settle(true);
          open(view.id);
        },
        onError: (error) => {
          attempt.settle(!isOutcomeUnknown(error));
          showError(error, {
            codeMessages: MOCK_EXAM_ERROR_MESSAGES,
            fallback: "selfStudy.mock.startFailed",
          });
        },
      },
    );
  }

  if (!examId)
    return (
      <MockExamStart
        setId={setId}
        total={total}
        wrong={wrong}
        isStarting={start.isPending}
        onStart={begin}
        onOpen={open}
      />
    );

  // The clock and the answers start from what the server says now, not from an earlier visit.
  if (exam.data && exam.isFetchedAfterMount)
    return exam.data.submittedAt ? (
      <MockExamResult
        exam={exam.data}
        isStarting={start.isPending}
        onBack={() => open(null)}
        onRetryWrong={() =>
          begin({
            retryOf: exam.data.id,
            shuffle: true,
            onlyWrong: false,
            timeLimitMinutes: exam.data.timeLimitMinutes,
          })
        }
      />
    ) : (
      <MockExamRun
        key={exam.data.id}
        setId={setId}
        title={title}
        exam={exam.data}
        fetchedAt={exam.dataUpdatedAt}
        onLeave={() => open(null)}
        onClosed={() => void exam.refetch()}
      />
    );

  if (exam.isError)
    return (
      <div className="flex flex-col items-center gap-3">
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(exam.error, tRoot, { codeMessages: MOCK_EXAM_ERROR_MESSAGES })}
          retryLabel={tCommon("retry")}
          onRetry={() => void exam.refetch()}
        />
        <Button variant="ghost" label={t("backToHistory")} onClick={() => open(null)} />
      </div>
    );
  return <Skeleton className="h-64 w-full rounded-card" aria-label={t("loading")} />;
}
