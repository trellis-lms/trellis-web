"use client";
import { isKeyHeld } from "@/entities/examRounds/examRounds.release";
import { useMyAssignment } from "@/entities/examRounds/examRounds.queries";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ATTEMPT_ERROR_MESSAGES } from "@/entities/examAttempts/examAttempts.constants";
import { useMyResult } from "@/entities/examAttempts/examAttempts.queries";
import { AttemptResultView } from "@/features/learning/shared/attempt/AttemptResultView";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import { isMissingResource } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";

const ResultMistakesNote = dynamic(
  () => import("../../mistakes/ResultMistakesNote").then((module) => module.ResultMistakesNote),
  { loading: () => null },
);

/** One handed-in paper as the server lets its student read it now: waiting, or the parts that are open. */
export function LiveResultDetail({ attemptId, from }: { attemptId: string; from?: string | undefined }) {
  const t = useTranslations("learnerRounds.result"),
    tCommon = useTranslations("examRounds.common"),
    tRoot = useTranslations();
  const result = useMyResult(attemptId);
  const isMissing = isMissingResource(result.error);
  // The result names no mode or closing time; the assignment it came from does.
  const assignment = useMyAssignment(result.data?.roundId ?? "", { enabled: Boolean(result.data?.roundId) });
  const [now] = useState(() => Date.now());
  const item = assignment.data?.item;
  const isClosed = Boolean(item?.closedAt) || Boolean(item?.closesAt && Date.parse(item.closesAt) <= now);
  const heldKey =
    assignment.data && isKeyHeld({ mode: assignment.data.mode, isClosed })
      ? { closesAt: item?.closesAt }
      : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ReturnButton from={from} fallback={LEARNING_ROUTES.results} />
      {result.data ? (
        <>
          <TrailName name={result.data.name} />
          <AttemptResultView result={result.data} heldKey={heldKey} />
          {result.data.roundId ? <ResultMistakesNote roundId={result.data.roundId} /> : null}
        </>
      ) : result.isPending ? (
        <div role="status" aria-label={tCommon("loading")} className="flex flex-col gap-4">
          <Skeleton height={112} />
          <Skeleton height={240} />
        </div>
      ) : isMissing ? (
        <EmptyState title={t("notFoundTitle")} description={t("notFoundNote")} />
      ) : (
        <ErrorState
          title={tCommon("loadFailed")}
          description={getApiErrorMessage(result.error, tRoot, { codeMessages: ATTEMPT_ERROR_MESSAGES })}
          retryLabel={tCommon("retry")}
          onRetry={() => void result.refetch()}
        />
      )}
    </div>
  );
}
