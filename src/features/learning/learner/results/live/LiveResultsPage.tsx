"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import { useMyAssignments } from "@/entities/examRounds/examRounds.queries";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import type { LearnerResult } from "@/entities/learning/assessment/learnerRounds.selectors";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ResultsView } from "../ResultsView";

/** One row per assigned exam: the paper handed in last, with its score once the student may see it. */
function toResult(item: AssignmentItem): LearnerResult[] {
  if (!item.lastHandedInAttemptId || !item.lastHandedInAt) return [];
  return [
    {
      // With several papers the open result may be of an earlier one.
      attemptId: item.resultAttemptId ?? item.lastHandedInAttemptId,
      roundId: item.id,
      classId: item.classId,
      name: item.name,
      examTitle: item.title,
      className: item.className,
      submittedAt: item.lastHandedInAt,
      isLate: item.late ?? false,
      isCounted: true,
      hasRetakes: false,
      status: item.resultStatus === RESULT_STATUS.RELEASED ? RESULT.RELEASED : RESULT.WAITING,
      ...(item.score === undefined || item.maxScore === undefined
        ? {}
        : { score: item.score, maximum: item.maxScore }),
    },
  ];
}

export function LiveResultsPage() {
  const t = useTranslations("examRounds.common"),
    tRoot = useTranslations();
  const assignments = useMyAssignments();
  if (assignments.isPending)
    return (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-4">
        <Skeleton height={64} />
        <Skeleton height={88} />
        <Skeleton height={240} />
      </div>
    );
  if (!assignments.data)
    return (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(assignments.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void assignments.refetch()}
      />
    );
  const results = assignments.data.items
    .flatMap(toResult)
    .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
  return <ResultsView isAvailable results={results} />;
}
