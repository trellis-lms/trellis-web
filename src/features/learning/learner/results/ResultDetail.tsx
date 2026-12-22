"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { Clock } from "@/ui/icons/lucide";
import { ATTEMPT_STATES as S } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import { ResultChoices } from "./ResultChoices";
import { TrailName } from "@/shared/navigation/TrailName";

const CHOICE_KINDS: readonly string[] = [QUESTION_KINDS.SINGLE_CHOICE, QUESTION_KINDS.MULTI_CHOICE];

// Only a released result shows it, and only then is its code worth fetching.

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
  const outcomes = attempt.outcomes ?? [];
  // Choices come with the "responses" channel, the key with the "answers" channel: each is absent when
  // the round's release rules withhold it, and the page then shows only what it was given.
  const responses = new Map((attempt.releasedResponses ?? []).map((item) => [item.revisionId, item]));
  const keys = new Map((attempt.answers ?? []).map((item) => [item.revisionId, item.options]));
  const showsPoints = outcomes.some((item) => item.points !== undefined);
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <TrailName name={delivery.name} />
          <h1 className="text-2xl font-semibold break-words">{delivery.name}</h1>
          <p className="text-sm text-fg-muted">
            {delivery.className ? `${delivery.className} · ` : ""}
            {delivery.title}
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
            <span className={`text-3xl font-semibold ${scoreTone(attempt.score, attempt.maximum)}`}>
              {tResults("score", { score: attempt.score, maximum: attempt.maximum })}
            </span>
          </p>
        ) : null}
      </header>

      {status === RESULT.WAITING ? (
        <section className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-warning-subtle">
            <Icon icon={Clock} size="md" color="primary" />
          </span>
          <div className="min-w-0 space-y-1">
            <h2 className="font-semibold">{t("waitingTitle")}</h2>
            <p className="text-sm text-fg-muted">{t("waitingNote")}</p>
          </div>
        </section>
      ) : (
        <section className="min-w-0 space-y-3">
          <h2 className="text-lg font-semibold">{t("byQuestion")}</h2>
          {outcomes.length ? (
            <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {outcomes.map((item, index) => (
                <li key={item.revisionId} className="min-w-0 space-y-2 px-4 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="min-w-0 font-medium break-words whitespace-pre-wrap">
                      {t("question", { number: index + 1 })} · <MathText text={item.prompt} />
                    </p>
                    {item.points !== undefined ? (
                      <span className={`text-sm font-semibold ${scoreTone(item.points, item.maximum)}`}>
                        {tResults("score", { score: item.points, maximum: item.maximum })}
                      </span>
                    ) : (
                      <span className="text-xs text-fg-muted">{t("outOf", { maximum: item.maximum })}</span>
                    )}
                  </div>
                  {(() => {
                    const response = responses.get(item.revisionId);
                    return response?.kind &&
                      CHOICE_KINDS.includes(response.kind) &&
                      response.choices.length ? (
                      <ResultChoices
                        choices={response.choices}
                        chosenIds={response.options}
                        keyIds={keys.get(item.revisionId)}
                      />
                    ) : null;
                  })()}
                  {item.feedback ? (
                    <div className="rounded-control bg-canvas p-3">
                      <Badge variant="info" label={t("feedback")} />
                      <p className="mt-2 text-sm whitespace-pre-wrap">{item.feedback}</p>
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : null}
          {!showsPoints ? <p className="text-xs text-fg-muted">{t("answersWithheld")}</p> : null}
        </section>
      )}
    </div>
  );
}
