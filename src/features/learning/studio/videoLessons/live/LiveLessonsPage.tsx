"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  DEFAULT_LESSON_FILTER,
  type LessonFilter,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { LESSON_PAGE_SIZE } from "@/entities/videoLessons/videoLessons.constants";
import { toLessonCard, toLessonQuery } from "@/entities/videoLessons/videoLessons.mappers";
import { useVideoLessons, useVideoLessonTotals } from "@/entities/videoLessons/videoLessons.queries";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { LessonCard } from "../list/LessonCard";
import { LessonListView } from "../list/LessonListView";
import { LessonQueryState } from "./LessonQueryState";

const SKELETON_CARDS = 3;
const CARD_HEIGHT = 300;
const GRID_CLASS = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

/** The teacher's video lessons, counted, filtered and paged by the server. */
export function LiveLessonsPage() {
  const totals = useVideoLessonTotals();
  const [filter, setFilter] = useState<LessonFilter>(DEFAULT_LESSON_FILTER);
  if (!totals.data) return <LessonQueryState error={totals.error} onRetry={() => void totals.refetch()} />;
  const { languages, lessons, active, overdue, completionRate } = totals.data;
  return (
    <LessonListView
      isEmpty={!lessons}
      totals={{ lessons, active, overdue, completionRate }}
      filter={filter}
      languages={languages}
      onFilter={setFilter}
      // Pages follow a cursor, so the server never says how many lessons match.
      count={undefined}
    >
      <LessonCards filter={filter} />
    </LessonListView>
  );
}

function LessonCards({ filter }: { filter: LessonFilter }) {
  const t = useTranslations("videoLessons.list"),
    tLive = useTranslations("videoLessons.live");
  const query = useDebouncedValue(filter.query);
  const params = toLessonQuery({ ...filter, query });
  const lessons = useVideoLessons(params, LESSON_PAGE_SIZE);
  const pager = useCursorPages(lessons, params);

  if (lessons.isPending)
    return (
      <div role="status" aria-label={tLive("loading")} className={GRID_CLASS}>
        {Array.from({ length: SKELETON_CARDS }, (_, slot) => (
          <Skeleton key={slot} height={CARD_HEIGHT} />
        ))}
      </div>
    );
  if (lessons.isError)
    return <LessonQueryState error={lessons.error} onRetry={() => void lessons.refetch()} />;
  if (!pager.items?.length) return <EmptyState title={t("noMatchTitle")} description={t("noMatchNote")} />;
  return (
    <>
      <ul aria-busy={lessons.isFetching} className={GRID_CLASS}>
        {pager.items.map((item) => (
          <li key={item.id} className="min-w-0">
            <LessonCard item={toLessonCard(item)} />
          </li>
        ))}
      </ul>
      <CursorPager pager={pager} />
    </>
  );
}
