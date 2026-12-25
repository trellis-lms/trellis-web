"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  VIDEO_LESSON_ACTIONS,
  VIDEO_LESSON_LIMITS,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  DEFAULT_LESSON_FILTER,
  filterLessons,
  lessonCardItem,
  lessonListItems,
  lessonTotals,
  type LessonFilter,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { contentOf } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { LessonCard } from "./list/LessonCard";
import { LessonListView } from "./list/LessonListView";

/** The video lessons of the sample store. */
export function VideoLessonsPage() {
  const t = useTranslations("videoLessons.list"),
    preview = useInstructorPreview(),
    showToast = useAppToast();
  const [filter, setFilter] = useState<LessonFilter>(DEFAULT_LESSON_FILTER);
  const items = lessonListItems(preview.model, preview.userId, preview.classNow);
  const visible = filterLessons(items, filter);

  function duplicate(lesson: VideoLesson) {
    const title = lesson.title || t("untitled"),
      suffix = t("copySuffix");
    const result = preview.applyVideoLesson(
      {
        kind: VIDEO_LESSON_ACTIONS.CREATE,
        isDraft: lesson.isDraft,
        content: {
          ...contentOf(lesson),
          title: `${title.slice(0, VIDEO_LESSON_LIMITS.TITLE - suffix.length - 1)} ${suffix}`,
        },
      },
      preview.generation,
    );
    showToast(
      result.ok ? { body: t("copied", { title }) } : { body: t("copyFailed"), tone: TOAST_TONES.ERROR },
    );
  }

  return (
    <LessonListView
      isEmpty={!items.length}
      totals={lessonTotals(items)}
      filter={filter}
      languages={[...new Set(items.map((item) => item.lesson.language))].toSorted()}
      onFilter={setFilter}
      count={visible.length}
    >
      {visible.length ? (
        // A new filter or order starts again from page one.
        <PagedList key={JSON.stringify(filter)} items={visible} pageSize={LIST_PAGE_SIZES.VIDEO_CARDS}>
          {(pageItems) => (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((item) => (
                <li key={item.lesson.id} className="min-w-0">
                  <LessonCard item={lessonCardItem(item)} onDuplicate={() => duplicate(item.lesson)} />
                </li>
              ))}
            </ul>
          )}
        </PagedList>
      ) : (
        <EmptyState title={t("noMatchTitle")} description={t("noMatchNote")} />
      )}
    </LessonListView>
  );
}
