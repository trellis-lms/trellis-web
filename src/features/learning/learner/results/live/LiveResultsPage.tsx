"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import { useMyResultCounts, useMyResults } from "@/entities/examRounds/examRounds.queries";
import type { MyResult } from "@/entities/examRounds/examRounds.types";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import type { ResultCardItem } from "../ResultCard";
import { ResultGrid, ResultsView } from "../ResultsView";

/** The server sends one line per exam: the paper its open score belongs to, else the last one handed in. */
const toCard = (item: MyResult): ResultCardItem => ({
  attemptId: item.attemptId,
  name: item.name,
  examTitle: item.examTitle,
  className: item.className,
  submittedAt: item.submittedAt,
  isLate: item.late,
  isCounted: true,
  hasRetakes: false,
  status: item.resultStatus === RESULT_STATUS.RELEASED ? RESULT.RELEASED : RESULT.WAITING,
  ...(item.score === undefined || item.maxScore === undefined
    ? {}
    : { score: item.score, maximum: item.maxScore }),
});

export function LiveResultsPage() {
  const t = useTranslations("examRounds.common"),
    tRoot = useTranslations();
  const counts = useMyResultCounts(),
    results = useMyResults();
  const pager = useCursorPages(results);
  if (counts.isPending || results.isPending)
    return (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-4">
        <Skeleton height={64} />
        <Skeleton height={88} />
        <Skeleton height={240} />
      </div>
    );
  if (!counts.data || !results.data) {
    const failed = counts.data ? results : counts;
    return (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(failed.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void failed.refetch()}
      />
    );
  }
  return (
    <ResultsView isAvailable figures={counts.data}>
      <ResultGrid items={(pager.items ?? []).map(toCard)} />
      <CursorPager pager={pager} />
    </ResultsView>
  );
}
