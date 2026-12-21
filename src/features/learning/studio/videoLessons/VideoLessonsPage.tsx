"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { CircleCheck, Clapperboard, Plus, Users } from "@/ui/icons/lucide";
import { lessonFigures } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { VideoLessonFigures } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

const TILE_CLASS = "flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4";

/** The teacher's video lessons: totals, then one card per lesson, newest first. */
export function VideoLessonsPage() {
  const t = useTranslations("videoLessons.list"),
    preview = useInstructorPreview();
  const rows = preview.model.videoLessons
    .filter((lesson) => lesson.ownerId === preview.userId)
    .map((lesson) => ({ lesson, figures: lessonFigures(preview.model, lesson) }));
  const totals = [
    { key: "lessons", icon: Clapperboard, tone: "bg-info-subtle", value: rows.length },
    {
      key: "students",
      icon: Users,
      tone: "bg-warning-subtle",
      value: rows.reduce((sum, row) => sum + row.figures.students, 0),
    },
    {
      key: "completed",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: rows.reduce((sum, row) => sum + row.figures.completed, 0),
    },
  ] as const;
  const create = (
    <Button
      variant="primary"
      icon={<Icon icon={Plus} size="sm" />}
      label={t("create")}
      href={STUDIO_ROUTES.studioNewVideoLesson}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {create}
      </header>
      {rows.length ? (
        <>
          <section aria-label={t("totalsLabel")} className="grid gap-3 sm:grid-cols-3">
            {totals.map((item) => (
              <div key={item.key} className={TILE_CLASS}>
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-control ${item.tone}`}
                >
                  <Icon icon={item.icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold">{item.value}</span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`totals.${item.key}`)}</span>
                </span>
              </div>
            ))}
          </section>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ lesson, figures }) => (
              <li key={lesson.id} className="min-w-0">
                <LessonCard lesson={lesson} figures={figures} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title={t("emptyTitle")} description={t("emptyNote")} actions={create} />
      )}
    </div>
  );
}

function LessonCard({ lesson, figures }: { lesson: VideoLesson; figures: VideoLessonFigures }) {
  const t = useTranslations("videoLessons.list"),
    { onLinkClick } = useOpenDocument();
  const editHref = STUDIO_ROUTES.studioEditVideoLesson(lesson.id);
  return (
    <Link
      href={lesson.isDraft ? editHref : STUDIO_ROUTES.studioVideoLesson(lesson.id)}
      onClick={lesson.isDraft ? onLinkClick(editHref) : undefined}
      className="group flex h-full min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-3 transition-colors duration-fast hover:border-border-strong"
    >
      <VideoThumbnail videoId={lesson.videoId} durationSeconds={lesson.durationSeconds} />
      <span className="min-w-0 px-1">
        <span className="line-clamp-2 block font-semibold break-words">{lesson.title || t("untitled")}</span>
        <span className="mt-1 block text-xs text-fg-muted">
          {t("meta", {
            sentences: lesson.keyCueIndexes.length,
            words: lesson.vocabulary.length,
          })}
        </span>
      </span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border px-1 pt-3 text-xs">
        <span className="text-fg-muted">
          {lesson.isDraft ? t("draft") : t("assigned", { count: figures.assignments })}
        </span>
        {figures.completionRate === undefined ? null : (
          <span className="font-semibold">
            {t("completion", { done: figures.completed, total: figures.students })}
          </span>
        )}
      </span>
    </Link>
  );
}
