"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import {
  DEFAULT_LESSON_FILTER,
  LESSON_FILTER_ALL,
  filterLessons,
  lessonListItems,
  type LessonFilter,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Plus } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { LessonCard } from "./list/LessonCard";
import { LessonFilters } from "./list/LessonFilters";
import { LessonTotals } from "./list/LessonTotals";

const FIRST_STEPS = ["paste", "review", "assign"] as const;

/** The teacher's video lessons: totals, filters, then one card per lesson, a page at a time. */
export function VideoLessonsPage() {
  const t = useTranslations("videoLessons.list"),
    preview = useInstructorPreview();
  const [filter, setFilter] = useState<LessonFilter>(DEFAULT_LESSON_FILTER);
  const items = lessonListItems(preview.model, preview.userId, preview.classNow);
  const visible = filterLessons(items, filter);
  const isNarrowed =
    filter.query.trim() !== "" ||
    filter.status !== LESSON_FILTER_ALL ||
    filter.language !== LESSON_FILTER_ALL;
  const create = (
    <Button
      variant="primary"
      icon={<Icon icon={Plus} size="sm" />}
      label={t("create")}
      href={STUDIO_ROUTES.studioNewVideoLesson}
    />
  );
  const clear = () => setFilter({ ...DEFAULT_LESSON_FILTER, sort: filter.sort });

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {items.length ? create : null}
      </header>
      {items.length ? (
        <>
          <LessonTotals
            items={items}
            status={filter.status}
            onStatus={(status) => setFilter({ ...filter, status })}
          />
          <LessonFilters
            filter={filter}
            languages={[...new Set(items.map((item) => item.lesson.language))].toSorted()}
            onChange={setFilter}
          />
          <section aria-label={t("listLabel")} className="flex min-w-0 flex-col gap-4">
            <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
              <p role="status" className="text-sm text-fg-muted">
                {t("found", { count: visible.length })}
              </p>
              {isNarrowed ? (
                <Button size="sm" variant="ghost" label={t("clearFilters")} onClick={clear} />
              ) : null}
            </div>
            {visible.length ? (
              // A new filter or order starts again from page one.
              <PagedList key={JSON.stringify(filter)} items={visible} pageSize={LIST_PAGE_SIZES.VIDEO_CARDS}>
                {(pageItems) => (
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {pageItems.map((item) => (
                      <li key={item.lesson.id} className="min-w-0">
                        <LessonCard item={item} />
                      </li>
                    ))}
                  </ul>
                )}
              </PagedList>
            ) : (
              <EmptyState title={t("noMatchTitle")} description={t("noMatchNote")} />
            )}
          </section>
        </>
      ) : (
        <div className="flex min-w-0 flex-col gap-6">
          <EmptyState title={t("emptyTitle")} description={t("emptyNote")} actions={create} />
          <ol className="grid gap-3 md:grid-cols-3">
            {FIRST_STEPS.map((step, index) => (
              <li key={step} className="flex gap-3 rounded-card border border-border bg-surface p-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-info-subtle text-sm font-semibold">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{t(`steps.${step}.title`)}</span>
                  <span className="mt-1 block text-sm text-fg-muted">{t(`steps.${step}.note`)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
