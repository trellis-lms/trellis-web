"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ATTEMPT_STATES as S } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import { TrailName } from "@/shared/navigation/TrailName";
import { ResultWaiting } from "@/features/learning/shared/attempt/ResultWaiting";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";

// Only a released result or a retaken round shows these, so their code is fetched only then.
const ResultBreakdown = dynamic(() => import("./ResultBreakdown").then((m) => m.ResultBreakdown), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});
const ResultMistakesNote = dynamic(
  () => import("../mistakes/ResultMistakesNote").then((m) => m.ResultMistakesNote),
  { loading: () => null },
);
const ReleasedAttempts = dynamic(() => import("./ReleasedAttempts").then((m) => m.ReleasedAttempts), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});

/**
 * One hand-in. Only this student's own attempts are in the runtime, so another student's id is "not
 * found"; what is shown past the hand-in itself is exactly what the round's release rules publish.
 */
export function ResultDetail({ attemptId, from }: { attemptId: string; from?: string | undefined }) {
  const t = useTranslations("learnerRounds.result"),
    tResults = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale,
    runtime = useOptionalAssessmentRuntime();
  const delivery = runtime?.deliveries.find((item) =>
    item.history.some((attempt) => attempt.id === attemptId && attempt.state === S.SUBMITTED),
  );
  const attempt = delivery?.history.find((item) => item.id === attemptId);
  const back = <ReturnButton from={from} fallback={LEARNING_ROUTES.results} />;
  if (!delivery || !attempt)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {back}
        <EmptyState title={t("notFoundTitle")} description={t("notFoundNote")} />
      </div>
    );
  const status = attempt.score !== undefined ? RESULT.RELEASED : RESULT.WAITING;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <TrailName name={delivery.name} />
          <h1 className="text-2xl font-semibold break-words">{delivery.name}</h1>
          <p className="text-sm text-fg-muted">
            {[delivery.className, delivery.title === delivery.name ? "" : delivery.title]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
            {t("handedInAt", {
              date: formatDateTime(attempt.submittedAt ?? attempt.startedAt ?? "", locale),
            })}
            {isFinishedLate(attempt.submittedAt, delivery.dueAt) ? (
              <Badge variant="warning" label={tResults("late")} />
            ) : null}
          </p>
        </div>
        {status === RESULT.RELEASED && attempt.score !== undefined && attempt.maximum !== undefined ? (
          <p className="shrink-0 sm:text-right">
            <span className="block text-xs text-fg-muted">{t("score")}</span>
            <PaperScore score={attempt.score} maximum={attempt.maximum} className="text-xl" hasPoints />
          </p>
        ) : null}
      </header>

      {delivery.history.length > 1 ? (
        <ReleasedAttempts delivery={delivery} currentId={attempt.id} from={from} />
      ) : null}

      {status === RESULT.WAITING ? (
        <ResultWaiting />
      ) : (
        <>
          <ResultMistakesNote roundId={delivery.id} />
          <ResultBreakdown attempt={attempt} />
        </>
      )}
    </div>
  );
}
