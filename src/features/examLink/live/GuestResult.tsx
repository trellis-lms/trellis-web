"use client";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useTranslations } from "next-intl";
import { EXAM_LINK_ERROR_MESSAGES } from "@/entities/examLinks/examLinks.constants";
import { hasResultToRead } from "@/entities/examAttempts/examAttempts.result";
import { useMyResult } from "@/entities/examAttempts/examAttempts.queries";
import { AttemptResultView } from "@/features/learning/shared/attempt/AttemptResultView";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ErrorState } from "@/ui/feedback/ErrorState";

/** The result of this browser's guest, on the link's own page: a guest has no results list. */
export function GuestResult({ attemptId }: { attemptId: string }) {
  const t = useTranslations("examRounds.common"),
    tLink = useTranslations("examLink"),
    tRoot = useTranslations();
  const result = useMyResult(attemptId);
  // With nothing open yet, the last hand-in above already says when the result comes.
  if (result.data)
    return hasResultToRead(result.data) ? (
      <AttemptResultView result={result.data} sectionTitle={tLink("resultTitle")} />
    ) : null;
  if (result.isPending)
    return (
      <div role="status" aria-label={t("loading")}>
        <Skeleton height={240} />
      </div>
    );
  return (
    <ErrorState
      title={t("loadFailed")}
      description={getApiErrorMessage(result.error, tRoot, { codeMessages: EXAM_LINK_ERROR_MESSAGES })}
      retryLabel={t("retry")}
      onRetry={() => void result.refetch()}
    />
  );
}
