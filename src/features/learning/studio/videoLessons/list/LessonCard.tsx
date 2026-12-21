"use client";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  VIDEO_LESSON_ACTIONS,
  VIDEO_LESSON_LIMITS,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  LESSON_STATUSES,
  type LessonListItem,
  type LessonStatus,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { contentOf } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { formatDate, formatLanguage, formatList } from "@/shared/lib/format";
import { Copy, Pencil, Send } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

// The menu is a second way to do things, so the list does not wait for its code.
const MoreMenu = dynamic(() => import("@astryxdesign/core/MoreMenu").then((module) => module.MoreMenu), {
  loading: () => <span className="block size-8" />,
});

const STATUS_VARIANTS: Record<LessonStatus, "neutral" | "info" | "success" | "warning"> = {
  [LESSON_STATUSES.DRAFT]: "warning",
  [LESSON_STATUSES.UNASSIGNED]: "neutral",
  [LESSON_STATUSES.ACTIVE]: "info",
  [LESSON_STATUSES.ENDED]: "neutral",
};

/** Kept inside the card, whose right edge is the edge of the screen on a phone. */
const MENU_POSITION = { alignment: "end" } as const;

/** One lesson: what it is, who has it until when, and how far they are. The whole card opens it. */
export function LessonCard({ item }: { item: LessonListItem }) {
  const { lesson, status, figures, current, classNames, overdue } = item;
  const t = useTranslations("videoLessons.list"),
    locale = useLocale() as Locale,
    router = useRouter(),
    preview = useInstructorPreview(),
    showToast = useAppToast(),
    { open, onLinkClick } = useOpenDocument();
  const editHref = STUDIO_ROUTES.studioEditVideoLesson(lesson.id);
  const assignHref = STUDIO_ROUTES.studioAssignVideoLesson(lesson.id);
  const title = lesson.title || t("untitled");

  function duplicate() {
    const suffix = t("copySuffix");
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
    <article className="group relative flex h-full min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-3 transition-colors duration-fast hover:border-border-strong">
      <VideoThumbnail videoId={lesson.videoId} durationSeconds={lesson.durationSeconds} />
      <div className="flex min-w-0 items-start gap-1 pl-1">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">
            <Link
              href={lesson.isDraft ? editHref : STUDIO_ROUTES.studioVideoLesson(lesson.id)}
              onClick={lesson.isDraft ? onLinkClick(editHref) : undefined}
              className="line-clamp-2 after:absolute after:inset-0 after:rounded-card"
            >
              {title}
            </Link>
          </h2>
          <p className="mt-1 truncate text-xs text-fg-muted">
            {[
              lesson.channel || (lesson.uploadName ? t("uploaded") : ""),
              formatLanguage(lesson.language, locale),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">
            {t("meta", { sentences: lesson.keyCueIndexes.length, words: lesson.vocabulary.length })}
            {" · "}
            {t("edited", { date: formatDate(lesson.updatedAt, locale) })}
          </p>
        </div>
        {/* Above the link that covers the card, as is every control below. */}
        <span className="relative shrink-0">
          <MoreMenu
            size="sm"
            {...MENU_POSITION}
            label={t("menuLabel", { title })}
            items={[
              ...(lesson.isDraft
                ? []
                : [
                    {
                      label: t("assign"),
                      icon: <Icon icon={Send} size="sm" />,
                      onClick: () => router.push(assignHref),
                    },
                  ]),
              { label: t("edit"), icon: <Icon icon={Pencil} size="sm" />, onClick: () => open(editHref) },
              { label: t("copy"), icon: <Icon icon={Copy} size="sm" />, onClick: duplicate },
            ]}
          />
        </span>
      </div>
      <div className="mt-auto flex min-w-0 flex-col gap-2 border-t border-border px-1 pt-3 text-xs">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <Badge variant={STATUS_VARIANTS[status]} label={t(`statuses.${status}`)} />
          {overdue ? (
            <span className="font-medium text-warning">{t("overdueCount", { count: overdue })}</span>
          ) : null}
        </div>
        {current ? (
          <>
            <p className="flex min-w-0 justify-between gap-3 text-fg-muted">
              <span className="truncate">{formatList(classNames, locale)}</span>
              <span className="shrink-0">{t("due", { date: formatDate(current.dueAt, locale) })}</span>
            </p>
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <ProgressBar
                  label={t("progressLabel")}
                  isLabelHidden
                  value={figures.completed}
                  max={Math.max(figures.students, 1)}
                  variant={figures.completed === figures.students ? "success" : "accent"}
                />
              </span>
              <span className="shrink-0 font-semibold">
                {t("completion", { done: figures.completed, total: figures.students })}
              </span>
            </div>
          </>
        ) : (
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="text-fg-muted">{t(lesson.isDraft ? "draftNote" : "unassignedNote")}</span>
            <span className="relative shrink-0">
              {lesson.isDraft ? (
                <Button size="sm" variant="secondary" label={t("resume")} onClick={() => open(editHref)} />
              ) : (
                <Button size="sm" variant="secondary" label={t("assign")} href={assignHref} />
              )}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
