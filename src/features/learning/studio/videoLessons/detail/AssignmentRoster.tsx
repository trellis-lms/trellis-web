"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  dictationAverage,
  sentencesDone,
  type RosterStanding,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import {
  VIDEO_LESSON_ACTIONS,
  VIDEO_STEP_ORDER,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { Bell, ChevronRight, FileText } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { RemindDialog } from "../../shared/reminders/RemindDialog";
import { StudentResultDrawer } from "./StudentResultDrawer";
import {
  PANEL_CLASS,
  QUIZ_LABELS,
  REMINDED_STATUSES,
  ROSTER_BADGES,
  ROSTER_PAGE_SIZE,
} from "./videoLessonDetail.constants";

/** Fixed tracks, so every figure sits under its heading whatever a row holds. */
const ROW_GRID =
  "sm:grid sm:grid-cols-[minmax(0,1fr)_repeat(4,3.5rem)_8.5rem_1rem] sm:items-center sm:gap-x-2";
const FIGURE_CLASS = "hidden text-center text-sm tabular-nums sm:block";

type Props = {
  assignment: VideoAssignment;
  lesson: VideoLesson;
  rows: readonly RosterStanding[];
  quiz: AssessmentSession | undefined;
};

/** Every student of the assignment, the ones to remind first. A row opens what that student did. */
export function AssignmentRoster({ assignment, lesson, rows, quiz }: Props) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    tStatus = useTranslations("videoLessons.rosterStatus"),
    tRemind = useTranslations("teaching.remind"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [openId, setOpenId] = useState<string | null>(null);
  const [reminding, setReminding] = useState(false);
  const toRemind = rows.filter((row) => REMINDED_STATUSES.has(row.status));
  const open = rows.find((row) => row.learner.id === openId);
  const total = lesson.keyCueIndexes.length;

  return (
    <section className={`${PANEL_CLASS} flex flex-col`} aria-labelledby="lesson-roster">
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id="lesson-roster" className="font-semibold">
          {t("rosterTitle", { count: rows.length })}
        </h2>
        {toRemind.length ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon icon={Bell} size="sm" />}
            label={tRemind("open", { count: toRemind.length })}
            onClick={() => setReminding(true)}
          />
        ) : null}
      </header>
      {rows.length ? (
        <>
          <div
            aria-hidden
            className={`hidden border-b border-border bg-surface-sunken px-4 py-2 text-xs text-fg-muted ${ROW_GRID}`}
          >
            <span>{t("columns.student")}</span>
            {VIDEO_STEP_ORDER.map((step) => (
              <span key={step} className="text-center">
                {tSteps(`${step}.title`)}
              </span>
            ))}
            <span className="text-center">{t("columns.score")}</span>
            <span>{t("columns.status")}</span>
          </div>
          <PagedList items={rows} pageSize={ROSTER_PAGE_SIZE}>
            {(page) => (
              <ul className="divide-y divide-border">
                {page.map((row) => {
                  const quizLabel = QUIZ_LABELS[row.quiz];
                  const average = dictationAverage(row.progress);
                  const counts = VIDEO_STEP_ORDER.map((step) => ({
                    step,
                    value: assignment.steps.includes(step)
                      ? `${sentencesDone(step, lesson, row.progress)}/${total}`
                      : t("notAsked"),
                  }));
                  const score = average === undefined ? t("tiles.none") : `${Math.round(average)}%`;
                  return (
                    <li key={row.learner.id}>
                      <button
                        type="button"
                        onClick={() => setOpenId(row.learner.id)}
                        className={`w-full px-4 py-3 text-left transition-colors duration-fast hover:bg-surface-hover ${ROW_GRID}`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar name={row.learner.name} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium break-words">{row.learner.name}</span>
                            <span className="block text-xs break-words text-fg-muted">
                              {row.progress
                                ? t("lastActive", {
                                    date: formatDate(
                                      row.finishedAt ?? row.progress.completedAt ?? row.progress.updatedAt,
                                      locale,
                                    ),
                                  })
                                : t("notOpened")}
                              {quizLabel ? ` · ${t(quizLabel)}` : ""}
                            </span>
                          </span>
                          <span className="shrink-0 sm:hidden">
                            <Badge variant={ROSTER_BADGES[row.status]} label={tStatus(row.status)} />
                          </span>
                        </span>
                        {counts.map(({ step, value }) => (
                          <span key={step} className={FIGURE_CLASS}>
                            <span className="sr-only">{tSteps(`${step}.title`)} </span>
                            {value}
                          </span>
                        ))}
                        <span className={`${FIGURE_CLASS} font-semibold`}>{score}</span>
                        <span className="hidden sm:block">
                          <Badge variant={ROSTER_BADGES[row.status]} label={tStatus(row.status)} />
                        </span>
                        <span className="hidden text-fg-muted sm:block">
                          <Icon icon={ChevronRight} size="sm" />
                        </span>
                        {row.progress ? (
                          <span className="mt-2 grid grid-cols-4 gap-2 text-center text-xs sm:hidden">
                            {[
                              ...counts.map(({ step, value }) => ({ label: tSteps(`${step}.title`), value })),
                              { label: t("columns.score"), value: score },
                            ].map((item) => (
                              <span
                                key={item.label}
                                className="flex flex-col rounded-control bg-surface-sunken px-1 py-1.5"
                              >
                                <span className="font-semibold tabular-nums">{item.value}</span>
                                <span className="text-fg-muted">{item.label}</span>
                              </span>
                            ))}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </PagedList>
        </>
      ) : (
        <p className="px-4 py-6 text-sm text-fg-muted">{t("noStudents")}</p>
      )}
      {quiz ? (
        <p className="mt-auto flex min-w-0 items-center gap-2 border-t border-border px-4 py-3 text-sm">
          <Icon icon={FileText} size="sm" color="secondary" />
          <span className="shrink-0 text-fg-muted">{t("quiz")}</span>
          <Link
            href={STUDIO_ROUTES.studioSession(quiz.id, SESSION_PANELS.RESULTS)}
            className="min-w-0 truncate font-medium text-fg-brand hover:underline"
          >
            {quiz.settings.name}
          </Link>
        </p>
      ) : null}
      {open ? (
        <StudentResultDrawer
          row={open}
          lesson={lesson}
          assignment={assignment}
          onClose={() => setOpenId(null)}
        />
      ) : null}
      {reminding ? (
        <RemindDialog
          students={toRemind.map((row) => row.learner)}
          message={tRemind("lessonMessage", {
            title: lesson.title,
            due: formatDateTime(assignment.dueAt, locale),
          })}
          sent={assignment.reminders}
          onSend={(reminder) =>
            preview.applyVideoLesson(
              {
                kind: VIDEO_LESSON_ACTIONS.REMIND,
                lessonId: lesson.id,
                assignmentId: assignment.id,
                ...reminder,
              },
              preview.generation,
            ).ok
          }
          onClose={() => setReminding(false)}
        />
      ) : null}
    </section>
  );
}
