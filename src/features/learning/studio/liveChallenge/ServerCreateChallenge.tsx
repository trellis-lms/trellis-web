"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { LIVE_ERROR_CODES, LIVE_ERROR_MESSAGES } from "@/entities/liveChallenge/liveChallenge.api.constants";
import { useCreateLiveChallenge } from "@/entities/liveChallenge/liveChallenge.queries";
import { useExams } from "@/entities/questionBank/questionBank.queries";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { CreateChallengeDialog, type CreateChallenge } from "./CreateChallengeDialog";

/** Opens a room on the server. An exam still given to students is opened only on a second, explicit click. */
export function ServerCreateChallenge({ classId, onClose }: { classId: string; onClose: () => void }) {
  const tRoot = useTranslations(),
    router = useRouter();
  const exams = useExams(),
    create = useCreateLiveChallenge(),
    attempt = useAttemptKey(classId);
  const [inUse, setInUse] = useState<readonly string[]>([]);
  useAllPages(exams);

  function open({ examId, settings }: CreateChallenge) {
    create.mutate(
      {
        key: attempt.current(),
        body: {
          classId,
          examId,
          confirmExamInUse: inUse.includes(examId),
          settings: {
            secondsPerQuestion: settings.secondsPerQuestion,
            speedPoints: settings.isSpeedScored,
            showLeaderboard: settings.isBoardShown,
          },
        },
      },
      {
        onSuccess: ({ id }) => {
          attempt.settle(true);
          router.push(STUDIO_ROUTES.studioLiveChallenge(id));
        },
        onError: (error) => {
          attempt.settle(!isOutcomeUnknown(error));
          if (ApiError.is(error, LIVE_ERROR_CODES.EXAM_IN_USE)) setInUse((ids) => [...ids, examId]);
        },
      },
    );
  }
  const error = exams.error ?? create.error;
  return (
    <CreateChallengeDialog
      exams={
        exams.data?.pages
          .flatMap((page) => page.items)
          .map(({ id, title }) => ({
            id,
            title,
            playableCount: null,
            skippedCount: 0,
            isAssigned: inUse.includes(id),
          })) ?? null
      }
      // The warning about an exam in use already says it, next to the exam.
      error={
        error && !ApiError.is(error, LIVE_ERROR_CODES.EXAM_IN_USE)
          ? getApiErrorMessage(error, tRoot, { codeMessages: LIVE_ERROR_MESSAGES })
          : null
      }
      isBusy={create.isPending || create.isSuccess}
      onCreate={open}
      onClose={onClose}
    />
  );
}
