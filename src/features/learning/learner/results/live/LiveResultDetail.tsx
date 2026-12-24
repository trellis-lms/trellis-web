"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ATTEMPT_ERROR_MESSAGES, RESULT_STATUS } from "@/entities/examAttempts/examAttempts.constants";
import { useMyResult } from "@/entities/examAttempts/examAttempts.queries";
import { shutPartsOf } from "@/entities/examAttempts/examAttempts.result";
import type { AttemptResult } from "@/entities/examAttempts/examAttempts.types";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ResultWaiting } from "../ResultWaiting";
import { LiveResultQuestions } from "./LiveResultQuestions";

/** One handed-in paper as the server lets its student read it now: waiting, or the parts that are open. */
export function LiveResultDetail({ attemptId, from }: { attemptId: string; from?: string | undefined }) {
  const t = useTranslations("learnerRounds.result"),
    tCommon = useTranslations("examRounds.common"),
    tRoot = useTranslations();
  const result = useMyResult(attemptId);
  const isMissing = ApiError.is(result.error) && result.error.status === HTTP_STATUS.NOT_FOUND;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ReturnButton from={from} fallback={LEARNING_ROUTES.results} />
      {result.data ? (
        <Result result={result.data} />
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

function Result({ result }: { result: AttemptResult }) {
  const t = useTranslations("learnerRounds.result"),
    tResults = useTranslations("learnerRounds.results"),
    tAttempt = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale;
  const isReleased = result.status === RESULT_STATUS.RELEASED;
  const shut = isReleased ? shutPartsOf(result) : [];
  return (
    <>
      <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <TrailName name={result.name} />
          <h1 className="text-2xl font-semibold break-words">{result.name}</h1>
          {result.title === result.name ? null : (
            <p className="text-sm break-words text-fg-muted">{result.title}</p>
          )}
          <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
            {t("handedInAt", { date: formatDateTime(result.handedInAt, locale) })}
            {result.late ? <Badge variant="warning" label={tResults("late")} /> : null}
          </p>
          <p className="text-xs text-fg-muted">{tAttempt(`kinds.${result.handInKind}`)}</p>
        </div>
        {result.score !== undefined && result.maxScore !== undefined ? (
          <p className="shrink-0 sm:text-right">
            <span className="block text-xs text-fg-muted">{t("score")}</span>
            <PaperScore score={result.score} maximum={result.maxScore} className="text-xl" hasPoints />
          </p>
        ) : null}
      </header>
      {isReleased ? (
        <>
          {shut.length ? (
            <p className="rounded-control bg-info-subtle p-3 text-sm">
              {t("shutParts", {
                parts: formatList(
                  shut.map((part) => t(`parts.${part}`)),
                  locale,
                ),
              })}
            </p>
          ) : null}
          <LiveResultQuestions sections={result.sections ?? []} />
        </>
      ) : (
        <ResultWaiting />
      )}
    </>
  );
}
