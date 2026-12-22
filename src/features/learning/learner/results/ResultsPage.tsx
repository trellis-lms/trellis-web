"use client";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ChevronRight, CircleCheck, Clock, FileText } from "@/ui/icons/lucide";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { LEARNER_RESULT_STATUSES as RESULT } from "@/entities/learning/assessment/learnerRounds.constants";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { useLearnerRounds } from "../assignments/useLearnerRounds";

/** Every exam the student handed in, newest first: waiting for the teacher, or with its score. */
export function ResultsPage() {
  const t = useTranslations("learnerRounds.results"),
    locale = useLocale() as Locale,
    { available, results } = useLearnerRounds();
  const linkBack = useReturnLink();
  const released = results.filter((item) => item.status === RESULT.RELEASED);
  // Papers have different totals, so the average is read on the 10-point scale.
  const shares = released.flatMap((item) =>
    item.isCounted && item.score !== undefined && item.maximum ? [item.score / item.maximum] : [],
  );
  const average = shares.length ? (shares.reduce((a, b) => a + b, 0) / shares.length) * GRADE_SCALE : null;
  const stats = [
    { key: "handedIn", icon: FileText, tone: "bg-info-subtle", value: String(results.length) },
    {
      key: "waiting",
      icon: Clock,
      tone: "bg-warning-subtle",
      value: String(results.length - released.length),
    },
    {
      key: "average",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: average === null ? "—" : formatNumber(average, locale, { maximumFractionDigits: 1 }),
    },
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      {!available || !results.length ? (
        <div id={TOUR_TARGETS.RESULT} className="rounded-card">
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyNote")}
            actions={
              available ? (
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
          <section id={TOUR_TARGETS.RESULT} aria-label={t("summary")} className="grid grid-cols-3 gap-3">
            {stats.map(({ key, icon, tone, value }) => (
              <div
                key={key}
                className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4"
              >
                <span
                  className={`hidden size-10 shrink-0 items-center justify-center rounded-control sm:flex ${tone}`}
                >
                  <Icon icon={icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold">{value}</span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`stats.${key}`)}</span>
                </span>
              </div>
            ))}
          </section>
          <PagedList items={results} pageSize={LIST_PAGE_SIZES.ROWS}>
            {(page) => (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {page.map((item) => (
                  <li key={item.attemptId}>
                    <Link
                      href={linkBack(LEARNING_ROUTES.result(item.attemptId))}
                      className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_13rem_9rem_auto] sm:items-center"
                    >
                      <span className="min-w-0 space-y-1">
                        <span className="block font-semibold break-words">{item.name}</span>
                        <span className="block text-xs text-fg-muted">
                          {[item.className, item.examTitle === item.name ? "" : item.examTitle]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                        {t("handedInAt", { date: formatDateTime(item.submittedAt, locale) })}
                        {item.isLate ? <Badge variant="warning" label={t("late")} /> : null}
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-sm">
                        {item.status === RESULT.RELEASED &&
                        item.score !== undefined &&
                        item.maximum !== undefined ? (
                          <span className={`font-semibold ${scoreTone(item.score, item.maximum)}`}>
                            {t("score", { score: item.score, maximum: item.maximum })}
                          </span>
                        ) : (
                          <Badge variant="warning" label={t("waitingBadge")} />
                        )}
                        {item.isCounted && item.hasRetakes ? <CountedScoreBadge /> : null}
                      </span>
                      <span className="hidden sm:block">
                        <Icon icon={ChevronRight} size="sm" color="secondary" />
                      </span>
                    </Link>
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
