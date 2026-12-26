"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useVideoAssignmentsOfClass } from "@/entities/videoLessons/videoLessons.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ClassVideoList } from "../../videoLessons/ClassVideoList";
import { LiveClassCards } from "./LiveClassCards";

const LIST_HEIGHT = 120;

/** The video lessons given to one class, read from the server. */
export function LiveClassVideoLessons({ classId }: { classId: string }) {
  const t = useTranslations("videoLessons.live"),
    tRoot = useTranslations();
  const assignments = useVideoAssignmentsOfClass(classId);
  const { items, ...pager } = useCursorPages(assignments);
  if (assignments.isPending)
    return (
      <div role="status" aria-label={t("loading")}>
        <Skeleton height={LIST_HEIGHT} />
      </div>
    );
  if (!items)
    return (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(assignments.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void assignments.refetch()}
      />
    );
  return (
    <>
      <ClassVideoList
        rows={items.map(({ id, lessonId, title, dueAt, completed, students, cancelledAt }) => ({
          id,
          lessonId,
          title,
          dueAt,
          done: completed,
          total: students,
          isCancelled: Boolean(cancelledAt),
        }))}
      />
      <CursorPager pager={pager} />
      {items.length ? <LiveClassCards classId={classId} /> : null}
    </>
  );
}
