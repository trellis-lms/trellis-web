"use client";
import { useLocale, useTranslations } from "next-intl";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { TeacherHomeLesson } from "@/entities/learning/home/home.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatList } from "@/shared/lib/format";

/** One running video lesson: its classes, the due date, how many finished and who is late. */
export function TeacherHomeLessonRow({ lesson }: { lesson: TeacherHomeLesson }) {
  const t = useTranslations("teaching.home"),
    locale = useLocale() as Locale;
  const completed = lesson.completed ?? 0,
    students = lesson.students ?? 0;
  return (
    <li>
      <Link
        href={STUDIO_ROUTES.studioVideoLesson(lesson.lessonId)}
        className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center"
      >
        <span className="min-w-0 space-y-1">
          <span className="block font-semibold break-words">{lesson.title}</span>
          <span className="block text-xs break-words text-fg-muted">
            {[
              formatList(lesson.classNames, locale),
              t("lessonDue", { at: formatDateTime(lesson.dueAt, locale) }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <span className="space-y-1">
          <span className="flex justify-between gap-2 text-xs text-fg-muted">
            <span>{t("lessonDone", { done: completed, total: students })}</span>
            {lesson.overdue ? (
              <span className="font-medium text-warning">
                {t("lessonOverdue", { count: lesson.overdue })}
              </span>
            ) : null}
          </span>
          <ProgressBar
            label={t("lessonProgress")}
            isLabelHidden
            value={completed}
            max={Math.max(students, 1)}
            variant={students && completed === students ? "success" : "accent"}
          />
        </span>
      </Link>
    </li>
  );
}
