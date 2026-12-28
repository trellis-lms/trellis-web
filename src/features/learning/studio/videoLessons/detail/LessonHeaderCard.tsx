"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { formatClock } from "@/features/learning/shared/learning.format";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { formatDate, formatLanguage } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { ArrowLeft, Pencil, Send } from "@/ui/icons/lucide";
import { PANEL_CLASS } from "./videoLessonDetail.constants";

export type LessonHeader = VideoLessonDraft & {
  id: string;
  isDraft: boolean;
  /** Edits the teacher has not saved as a lesson yet. */
  hasUnsavedEdits: boolean;
  updatedAt: string;
};

/** What the lesson is made of, with the one thing to do with it. */
export function LessonHeaderCard({ lesson, onAssign }: { lesson: LessonHeader; onAssign: () => void }) {
  const t = useTranslations("videoLessons.detail"),
    locale = useLocale() as Locale,
    { open } = useOpenDocument(),
    // A lesson is given to classes, so there is nothing to give it to while classes are off.
    isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const facts = [
    ["channel", lesson.channel || (lesson.uploadName ? t("uploaded") : "")],
    ["length", formatClock(lesson.durationSeconds)],
    ["language", formatLanguage(lesson.language, locale)],
    ["sentences", String(lesson.keyCueIndexes.length)],
    ["words", String(lesson.vocabulary.length)],
    ["updated", formatDate(lesson.updatedAt, locale)],
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <span>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("toList")}
          href={STUDIO_ROUTES.studioVideoLessons}
        />
      </span>
      <header className={`${PANEL_CLASS} flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:gap-5`}>
        <VideoThumbnail
          videoId={lesson.videoId}
          durationSeconds={lesson.durationSeconds}
          className="shrink-0 sm:w-56 sm:self-start lg:w-64"
        />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <h1 className="min-w-0 text-2xl font-semibold break-words">{lesson.title || t("untitled")}</h1>
            <span className="flex shrink-0 flex-wrap gap-2">
              <Button
                variant={lesson.isDraft ? "primary" : "secondary"}
                icon={<Icon icon={Pencil} size="sm" />}
                label={t(lesson.isDraft || lesson.hasUnsavedEdits ? "continueEditing" : "edit")}
                onClick={() => open(STUDIO_ROUTES.studioEditVideoLesson(lesson.id))}
              />
              {lesson.isDraft || !isClassesOpen ? null : (
                <Button
                  variant="primary"
                  icon={<Icon icon={Send} size="sm" />}
                  label={t("assign")}
                  onClick={onAssign}
                />
              )}
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 xl:grid-cols-6">
            {facts.map(([key, value]) =>
              value ? (
                <div key={key} className="min-w-0">
                  <dt className="text-xs text-fg-muted">{t(`facts.${key}`)}</dt>
                  <dd className="mt-0.5 truncate text-sm font-medium">{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      </header>
    </div>
  );
}
