"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  LESSON_STATUSES,
  type LessonCardItem,
  type LessonStatus,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { formatDate, formatLanguage, formatList } from "@/shared/lib/format";
import { Copy, Pencil, Send } from "@/ui/icons/lucide";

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
export function LessonCard({
  item,
  onDuplicate,
}: {
  item: LessonCardItem;
  /** Absent where a lesson cannot be copied. */
  onDuplicate?: () => void;
}) {
  const { status, overdue } = item;
  const isDraft = status === LESSON_STATUSES.DRAFT;
  const isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const t = useTranslations("videoLessons.list"),
    locale = useLocale() as Locale,
    router = useRouter(),
    { open, onLinkClick } = useOpenDocument();
  const editHref = STUDIO_ROUTES.studioEditVideoLesson(item.id);
  const assignHref = STUDIO_ROUTES.studioAssignVideoLesson(item.id);
  const title = item.title || t("untitled");

  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-3 transition-colors duration-fast hover:border-border-strong">
      <VideoThumbnail videoId={item.videoId} durationSeconds={item.durationSeconds} />
      <div className="flex min-w-0 items-start gap-1 pl-1">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">
            <Link
              href={isDraft ? editHref : STUDIO_ROUTES.studioVideoLesson(item.id)}
              onClick={isDraft ? onLinkClick(editHref) : undefined}
              className="line-clamp-2 after:absolute after:inset-0 after:rounded-card"
            >
              {title}
            </Link>
          </h2>
          <p className="mt-1 truncate text-xs text-fg-muted">
            {[item.channel || (item.isUpload ? t("uploaded") : ""), formatLanguage(item.language, locale)]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">
            {t("meta", { sentences: item.sentenceCount, words: item.wordCount })}
            {item.updatedAt ? ` · ${t("edited", { date: formatDate(item.updatedAt, locale) })}` : null}
          </p>
        </div>
        {/* Above the link that covers the card, as is every control below. */}
        <span className="relative shrink-0">
          <MoreMenu
            size="sm"
            {...MENU_POSITION}
            label={t("menuLabel", { title })}
            items={[
              ...(isDraft || !isClassesOpen
                ? []
                : [
                    {
                      label: t("assign"),
                      icon: <Icon icon={Send} size="sm" />,
                      onClick: () => router.push(assignHref),
                    },
                  ]),
              { label: t("edit"), icon: <Icon icon={Pencil} size="sm" />, onClick: () => open(editHref) },
              ...(onDuplicate
                ? [{ label: t("copy"), icon: <Icon icon={Copy} size="sm" />, onClick: onDuplicate }]
                : []),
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
        {item.dueAt ? (
          <>
            <p className="flex min-w-0 justify-between gap-3 text-fg-muted">
              <span className="truncate">{formatList(item.classNames, locale)}</span>
              <span className="shrink-0">{t("due", { date: formatDate(item.dueAt, locale) })}</span>
            </p>
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <ProgressBar
                  label={t("progressLabel")}
                  isLabelHidden
                  value={item.completed}
                  max={Math.max(item.students, 1)}
                  variant={item.completed === item.students ? "success" : "accent"}
                />
              </span>
              <span className="shrink-0 font-semibold">
                {t("completion", { done: item.completed, total: item.students })}
              </span>
            </div>
          </>
        ) : (
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="text-fg-muted">{t(isDraft ? "draftNote" : "unassignedNote")}</span>
            <span className="relative shrink-0">
              {isDraft ? (
                <Button size="sm" variant="secondary" label={t("resume")} onClick={() => open(editHref)} />
              ) : isClassesOpen ? (
                <Button size="sm" variant="secondary" label={t("assign")} href={assignHref} />
              ) : null}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
