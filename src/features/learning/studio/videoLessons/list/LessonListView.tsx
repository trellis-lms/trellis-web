"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  DEFAULT_LESSON_FILTER,
  isLessonFilterOn,
  type LessonFilter,
  type LessonTotalFigures,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { FirstUse } from "@/features/learning/shared/onboarding/FirstUse";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Plus } from "@/ui/icons/lucide";
import { LessonFilters } from "./LessonFilters";
import { LessonTotals } from "./LessonTotals";

const FIRST_STEPS = ["paste", "review", "assign"] as const;

type Props = {
  /** The teacher has no lesson at all, so there is nothing to count or filter. */
  isEmpty: boolean;
  totals: LessonTotalFigures;
  filter: LessonFilter;
  languages: readonly string[];
  onFilter: (filter: LessonFilter) => void;
  /** Lessons the filter leaves, or undefined while that is not known. */
  count: number | undefined;
  /** The cards, or what stands in for them. */
  children: ReactNode;
};

/** The teacher's video lessons: totals, filters, then one card per lesson. */
export function LessonListView({ isEmpty, totals, filter, languages, onFilter, count, children }: Props) {
  const t = useTranslations("videoLessons.list");
  const isNarrowed = isLessonFilterOn(filter);
  const create = (
    <Button
      variant="primary"
      icon={<Icon icon={Plus} size="sm" />}
      label={t("create")}
      href={STUDIO_ROUTES.studioNewVideoLesson}
    />
  );
  const clear = () => onFilter({ ...DEFAULT_LESSON_FILTER, sort: filter.sort });

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {isEmpty ? null : create}
      </header>
      {!isEmpty ? (
        <>
          <LessonTotals
            totals={totals}
            status={filter.status}
            onStatus={(status) => onFilter({ ...filter, status })}
          />
          <LessonFilters filter={filter} languages={languages} onChange={onFilter} />
          <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-4">
            {count !== undefined || isNarrowed ? (
              <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
                <p role="status" className="text-sm text-fg-muted">
                  {count === undefined ? null : t("found", { count })}
                </p>
                {isNarrowed ? (
                  <Button size="sm" variant="ghost" label={t("clearFilters")} onClick={clear} />
                ) : null}
              </div>
            ) : null}
            {children}
          </section>
        </>
      ) : (
        <FirstUse
          title={t("emptyTitle")}
          description={t("emptyNote")}
          action={create}
          steps={FIRST_STEPS.map((step) => ({
            key: step,
            title: t(`steps.${step}.title`),
            note: t(`steps.${step}.note`),
          }))}
        />
      )}
    </div>
  );
}
