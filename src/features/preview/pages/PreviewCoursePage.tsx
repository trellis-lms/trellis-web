"use client";

import { useLocale, useTranslations } from "next-intl";
import { PREVIEW_ERROR_MESSAGES, PREVIEW_UNAVAILABLE_SECTIONS } from "@/entities/preview/preview.constants";
import { isPreviewEnded, usePreviewCourse } from "@/entities/preview/preview.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { formatDateTime } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { SCREEN_STATES } from "@/ui/layout/PageShell";
import { Prose } from "@/ui/primitives/Prose";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { PreviewBanner } from "../components/PreviewBanner";
import { PreviewEnded } from "../components/PreviewEnded";
import { PreviewNotFound } from "../components/PreviewNotFound";
import { PreviewUnavailableSection } from "../components/PreviewUnavailableSection";
import { PreviewViewerProvider, usePreviewViewer } from "../providers/PreviewViewerProvider";

/** `/preview/[previewId]`: the course as its learners get it, read under the preview lens. */
export function PreviewCoursePage({ previewId, courseCode }: { previewId: string; courseCode?: string }) {
  return (
    <PreviewViewerProvider previewId={previewId}>
      <PreviewCourse courseCode={courseCode} />
    </PreviewViewerProvider>
  );
}

function PreviewCourse({ courseCode }: { courseCode?: string }) {
  const t = useTranslations("preview");
  const tAll = useTranslations();
  const locale = useLocale();
  const { previewId } = usePreviewViewer();
  const course = usePreviewCourse(previewId, courseCode ?? "");

  if (!courseCode) return <PreviewNotFound />;
  if (isPreviewEnded(course.error)) return <PreviewEnded />;

  const state = screenStateOf(course);

  return (
    <div className="flex flex-col gap-4">
      <PreviewBanner courseName={course.data?.name} />
      {state === SCREEN_STATES.LOADING ? (
        <div className="flex max-w-3xl flex-col gap-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-24 w-full rounded-card" />
        </div>
      ) : null}
      {state === SCREEN_STATES.NOT_FOUND ? <PreviewNotFound /> : null}
      {state === SCREEN_STATES.ERROR ? (
        <ErrorState
          title={t("errorTitle")}
          description={getApiErrorMessage(course.error, tAll, { codeMessages: PREVIEW_ERROR_MESSAGES })}
          retryLabel={tAll("common.actions.retry")}
          onRetry={() => void course.refetch()}
        />
      ) : null}
      {course.data ? (
        <article className="flex max-w-3xl flex-col gap-4">
          <h1 className="text-2xl font-semibold break-words text-fg">{course.data.name}</h1>
          {course.data.activatedAt ? (
            <time dateTime={course.data.activatedAt} className="text-sm text-fg-muted">
              {t("activatedAt", { date: formatDateTime(course.data.activatedAt, locale) })}
            </time>
          ) : (
            <p className="text-sm text-fg-muted">{t("notPublished")}</p>
          )}
          <Prose>
            <p className="whitespace-pre-line">{course.data.description}</p>
          </Prose>
          <div className="flex flex-col gap-3">
            {PREVIEW_UNAVAILABLE_SECTIONS.map((section) => (
              <PreviewUnavailableSection key={section} section={section} />
            ))}
          </div>
        </article>
      ) : null}
    </div>
  );
}
