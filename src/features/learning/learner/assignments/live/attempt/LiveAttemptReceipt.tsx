"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  ATTEMPT_ERROR_MESSAGES,
  ATTEMPT_STATES,
  RESULT_STATUS,
} from "@/entities/examAttempts/examAttempts.constants";
import { useMyAttempt, useMyResult } from "@/entities/examAttempts/examAttempts.queries";
import type { AttemptView } from "@/entities/examAttempts/examAttempts.types";
import { useMyAssignment } from "@/entities/examRounds/examRounds.queries";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { withReturnTo } from "@/shared/navigation/returnTo";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { CircleCheck } from "@/ui/icons/lucide";
import { GoTo } from "@/features/learning/shared/attempt/GoTo";
import { answeredOf } from "@/features/learning/shared/attempt/handInSummary";

/**
 * What a student sees after handing in, however the paper was handed in: the result when it is open
 * already, else when, how, and how many answered.
 */
export function LiveAttemptReceipt({ roundId, attemptId }: { roundId: string; attemptId: string }) {
  const t = useTranslations("examRounds.attempt"),
    tRoot = useTranslations();
  const attempt = useMyAttempt(attemptId);
  const assignment = useMyAssignment(roundId);
  const isHandedIn = attempt.data?.state === ATTEMPT_STATES.HANDED_IN;
  const result = useMyResult(attemptId, { enabled: isHandedIn });
  const detailHref = LEARNING_ROUTES.assignment(roundId);

  const body = (() => {
    if (attempt.isPending || (isHandedIn && result.isPending))
      return (
        <div role="status" aria-label={t("loading")} className="flex flex-col gap-4">
          <Skeleton height={56} />
          <Skeleton height={160} />
        </div>
      );
    if (!attempt.data) {
      const isMissing = ApiError.is(attempt.error) && attempt.error.status === HTTP_STATUS.NOT_FOUND;
      return isMissing ? (
        <EmptyState
          title={t("notFoundTitle")}
          description={t("notFoundNote")}
          actions={
            <Button variant="secondary" label={t("allAssignments")} href={LEARNING_ROUTES.assignments} />
          }
        />
      ) : (
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(attempt.error, tRoot, { codeMessages: ATTEMPT_ERROR_MESSAGES })}
          retryLabel={t("retry")}
          onRetry={() => void attempt.refetch()}
        />
      );
    }
    if (!isHandedIn)
      // Not handed in yet: the "empty" state of a receipt, with the way back to the paper.
      return (
        <EmptyState
          title={t("notHandedInTitle")}
          description={t("notHandedInNote")}
          actions={
            <Button
              variant="primary"
              label={t("continue")}
              href={LEARNING_ROUTES.assignmentTake(roundId, attemptId)}
            />
          }
        />
      );
    if (result.data?.status === RESULT_STATUS.RELEASED)
      return (
        <GoTo href={withReturnTo(LEARNING_ROUTES.result(attemptId), detailHref)} note={t("openingResult")} />
      );
    return <Receipt view={attempt.data} roundName={assignment.data?.item.name} detailHref={detailHref} />;
  })();

  return <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-5">{body}</div>;
}

function Receipt({
  view,
  roundName,
  detailHref,
}: {
  view: AttemptView;
  roundName?: string;
  detailHref: string;
}) {
  const t = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale;
  const { answered, total } = answeredOf(view);
  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 sm:p-7">
      {roundName ? <TrailName name={roundName} /> : null}
      <header className="flex min-w-0 items-start gap-3">
        <span className="text-success">
          <Icon icon={CircleCheck} size="lg" />
        </span>
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold">{t("receiptTitle")}</h1>
          {roundName ? <p className="text-sm break-words text-fg-muted">{roundName}</p> : null}
        </div>
      </header>
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-card border border-border p-4">
          <dt className="text-xs text-fg-muted">{t("handedInAt")}</dt>
          <dd className="mt-1 text-sm font-semibold break-words">
            {view.handedInAt ? formatDateTime(view.handedInAt, locale) : null}
          </dd>
        </div>
        <div className="min-w-0 rounded-card border border-border p-4">
          <dt className="text-xs text-fg-muted">{t("answeredLabel")}</dt>
          <dd className="mt-1 text-sm font-semibold">{t("answeredCount", { answered, total })}</dd>
        </div>
      </dl>
      {view.handInKind ? <p className="text-sm">{t(`kinds.${view.handInKind}`)}</p> : null}
      <p className="text-sm text-fg-muted">{t("resultsLater")}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" label={t("backToAssignment")} href={detailHref} />
        <Button variant="secondary" label={t("allResults")} href={LEARNING_ROUTES.results} />
      </div>
    </section>
  );
}
