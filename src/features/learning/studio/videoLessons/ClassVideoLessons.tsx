"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ChevronRight, Clapperboard } from "@/ui/icons/lucide";
import { tileTone } from "@/features/learning/shared/tileTone";
import { VIDEO_PROGRESS_STATES as STATE } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  assignmentRoster,
  assignmentsForCohort,
  assignedLesson,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

/** The video lessons given to one class, with how many of its students finished each. */
export function ClassVideoLessons({ cohortId }: { cohortId: string }) {
  const t = useTranslations("videoLessons.classSection"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const rows = assignmentsForCohort(preview.model, cohortId).flatMap((assignment) => {
    const lesson = assignedLesson(preview.model, assignment);
    if (!lesson) return [];
    const roster = assignmentRoster(preview.model, assignment, lesson, preview.classNow).filter(
      (row) => row.cohort.id === cohortId,
    );
    return [
      {
        assignment,
        lesson,
        done: roster.filter((row) => row.state === STATE.COMPLETED).length,
        total: roster.length,
      },
    ];
  });
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      {rows.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {rows.map(({ assignment, lesson, done, total }) => (
            <li key={assignment.id}>
              <Link
                href={STUDIO_ROUTES.studioVideoLesson(lesson.id)}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors duration-fast hover:bg-surface-hover"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tileTone(lesson.title)}`}
                >
                  <Icon icon={Clapperboard} size="sm" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{lesson.title}</span>
                  <span className="block text-xs text-fg-muted">
                    {t("due", { date: formatDateTime(assignment.dueAt, locale) })} ·{" "}
                    {t("completed", { done, total })}
                  </span>
                </span>
                <Icon icon={ChevronRight} size="sm" color="secondary" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
          {t("empty")}{" "}
          <Link href={STUDIO_ROUTES.studioVideoLessons} className="font-medium text-fg underline">
            {t("emptyAction")}
          </Link>
        </p>
      )}
    </section>
  );
}
