"use client";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import type { LearnerResult } from "@/entities/learning/assessment/learnerRounds.selectors";
import { ResultCard } from "./ResultCard";

/** Every exam the student handed in, newest first: waiting for the teacher, or with its score. */
export function ResultsView({
  isAvailable,
  results,
}: {
  isAvailable: boolean;
  results: readonly LearnerResult[];
}) {
  const t = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale;
  const released = results.filter((item) => item.status === RESULT.RELEASED);
  // Papers have different totals, so the average is read on the 10-point scale.
  const shares = released.flatMap((item) =>
    item.isCounted && item.score !== undefined && item.maximum ? [item.score / item.maximum] : [],
  );
  const average = shares.length ? (shares.reduce((a, b) => a + b, 0) / shares.length) * GRADE_SCALE : null;
  const figures = [
    ["handedIn", String(results.length)],
    ["waiting", String(results.length - released.length)],
    [
      "average",
      average === null
        ? "—"
        : `${formatNumber(average, locale, { maximumFractionDigits: 1 })}/${GRADE_SCALE}`,
    ],
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      {!isAvailable || !results.length ? (
        <div id={TOUR_TARGETS.RESULT} className="rounded-card">
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyNote")}
            actions={
              isAvailable ? (
                <span className="flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" label={t("emptyAction")} href={LEARNING_ROUTES.assignments} />
                  <TourLink role={START_GUIDE_ROLES.STUDENT} stepId={TOUR_STEP_IDS.RESULT} />
                </span>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <dl
            id={TOUR_TARGETS.RESULT}
            aria-label={t("summary")}
            className="flex min-w-0 flex-wrap gap-x-6 gap-y-1 text-sm"
          >
            {figures.map(([key, value]) => (
              <div key={key} className="flex items-baseline gap-1.5">
                <dt className="text-fg-muted">{t(`stats.${key}`)}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <PagedList items={results} pageSize={LIST_PAGE_SIZES.CARDS}>
            {(page) => (
              <ul className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {page.map((item) => (
                  <li key={item.attemptId} className="min-w-0">
                    <ResultCard item={item} />
                  </li>
                ))}
              </ul>
            )}
          </PagedList>
        </>
      )}
    </div>
  );
}
