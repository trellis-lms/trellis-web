"use client";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CalendarClock, CircleCheck, ClipboardCheck } from "@/ui/icons/lucide";
import {
  LEARNER_ROUND_STATUSES as STATUS,
  type LearnerRoundStatus,
} from "@/entities/learning/assessment/learnerRounds.constants";
import { resultForRound } from "../classes/studentClasses.utils";
import { LearnerRoundRow } from "./LearnerRoundRow";
import { useLearnerRounds } from "./useLearnerRounds";

/** The sections, in the order a student works through them: now, soon, then what is behind them. */
const SECTIONS = [
  { key: "toDo", statuses: [STATUS.IN_PROGRESS, STATUS.TO_DO], icon: ClipboardCheck, tone: "bg-info-subtle" },
  { key: "upcoming", statuses: [STATUS.UPCOMING], icon: CalendarClock, tone: "bg-warning-subtle" },
  { key: "done", statuses: [STATUS.HANDED_IN, STATUS.MISSED], icon: CircleCheck, tone: "bg-success-subtle" },
] as const satisfies readonly {
  key: string;
  statuses: readonly LearnerRoundStatus[];
  icon: typeof ClipboardCheck;
  tone: string;
}[];

/** Everything the teacher gave this student, soonest due first, grouped by what to do about it. */
export function AssignmentsBoard() {
  const t = useTranslations("learnerRounds.assignments"),
    { available, rounds, results } = useLearnerRounds();
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      {!available || !rounds.length ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyNote")}
          actions={
            available ? (
              <Button variant="secondary" label={t("emptyAction")} href={LEARNING_ROUTES.myClasses} />
            ) : undefined
          }
        />
      ) : (
        <>
          <section aria-label={t("summary")} className="grid grid-cols-3 gap-3">
            {SECTIONS.map(({ key, statuses, icon, tone }) => (
              <div
                key={key}
                className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4"
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
                  <Icon icon={icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold">
                    {rounds.filter((round) => statuses.some((status) => status === round.status)).length}
                  </span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`sections.${key}`)}</span>
                </span>
              </div>
            ))}
          </section>
          {SECTIONS.map(({ key, statuses }) => {
            const items = rounds.filter((round) => statuses.some((status) => status === round.status));
            return items.length ? (
              <section key={key} className="min-w-0 space-y-3">
                <h2 className="text-lg font-semibold">{t(`sections.${key}`)}</h2>
                <PagedList items={items} pageSize={LIST_PAGE_SIZES.ROWS}>
                  {(page) => (
                    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                      {page.map((round) => (
                        <LearnerRoundRow
                          key={round.id}
                          round={round}
                          result={resultForRound(results, round.id)}
                        />
                      ))}
                    </ul>
                  )}
                </PagedList>
              </section>
            ) : null;
          })}
        </>
      )}
    </div>
  );
}
