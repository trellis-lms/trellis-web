"use client";
import type { ReactNode } from "react";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import type { LearnerResult } from "@/entities/learning/assessment/learnerRounds.selectors";
import { ResultCard, type ResultCardItem } from "./ResultCard";

/** The figures above the cards, over every paper handed in, not only the page on screen. */
export type ResultFigures = {
  handedIn: number;
  waiting: number;
  /** Mean share of the full score of the released papers that count, from 0 to 1; absent with none. */
  averageShare?: number | undefined;
};

/** The figures of a whole list, for a store that holds every result at once. */
export function figuresOf(results: readonly LearnerResult[]): ResultFigures {
  const released = results.filter((item) => item.status === RESULT.RELEASED);
  const shares = released.flatMap((item) =>
    item.isCounted && item.score !== undefined && item.maximum ? [item.score / item.maximum] : [],
  );
  return {
    handedIn: results.length,
    waiting: results.length - released.length,
    averageShare: shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : undefined,
  };
}

/** Every exam the student handed in, newest first: waiting for the teacher, or with its score. */
export function ResultsView({
  isAvailable,
  figures,
  children,
}: {
  isAvailable: boolean;
  figures: ResultFigures;
  /** The cards of the page on screen, with their pager. */
  children: ReactNode;
}) {
  const t = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale;
  // Papers have different totals, so the average is read on the 10-point scale.
  const average =
    figures.averageShare === undefined
      ? "—"
      : `${formatNumber(figures.averageShare * GRADE_SCALE, locale, { maximumFractionDigits: 1 })}/${GRADE_SCALE}`;
  const shown = [
    ["handedIn", String(figures.handedIn)],
    ["waiting", String(figures.waiting)],
    ["average", average],
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      {!isAvailable || !figures.handedIn ? (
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
            {shown.map(([key, value]) => (
              <div key={key} className="flex items-baseline gap-1.5">
                <dt className="text-fg-muted">{t(`stats.${key}`)}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {children}
        </>
      )}
    </div>
  );
}

/** One page of result cards. */
export function ResultGrid({ items }: { items: readonly ResultCardItem[] }) {
  return (
    <ul className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.attemptId} className="min-w-0">
          <ResultCard item={item} />
        </li>
      ))}
    </ul>
  );
}
