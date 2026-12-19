"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { Send } from "@/ui/icons/lucide";
import { formatClock } from "@/features/learning/shared/learning.format";
import { VIDEO_PROGRESS_STATES as STATE } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  assignmentRoster,
  dictationAverage,
  findQuiz,
  findVideoLesson,
  lessonFigures,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { AssignVideoDialog } from "./AssignVideoDialog";

const STATE_BADGES = {
  [STATE.NOT_STARTED]: "neutral",
  [STATE.STARTED]: "info",
  [STATE.COMPLETED]: "success",
} as const;
const SECTION_CLASS = "min-w-0 space-y-3";
const CARD_CLASS = "overflow-hidden rounded-card border border-border bg-surface";

/** One lesson: what it teaches, every time it was given, and where each student stands. */
export function VideoLessonDetail({ lessonId }: { lessonId: string }) {
  const t = useTranslations("videoLessons.detail"),
    preview = useInstructorPreview();
  const [assigning, setAssigning] = useState(false);
  const lesson = findVideoLesson(preview.model, lessonId);
  if (!lesson || lesson.ownerId !== preview.userId)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toList")} href={STUDIO_ROUTES.studioVideoLessons} />}
      />
    );
  const figures = lessonFigures(preview.model, lesson);
  const assignments = preview.model.videoAssignments.filter((item) => item.lessonId === lesson.id);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
        <VideoThumbnail
          videoId={lesson.videoId}
          durationSeconds={lesson.durationSeconds}
          className="sm:w-60"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold break-words">{lesson.title}</h1>
            <p className="mt-1 text-sm text-fg-muted">
              {[lesson.channel, formatClock(lesson.durationSeconds)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <p className="text-sm">
            {t("figures", {
              sentences: lesson.keyCueIndexes.length,
              words: lesson.vocabulary.length,
              assignments: figures.assignments,
            })}
          </p>
          <span>
            <Button
              variant="primary"
              icon={<Icon icon={Send} size="sm" />}
              label={t("assign")}
              onClick={() => setAssigning(true)}
            />
          </span>
        </div>
      </header>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={SECTION_CLASS} aria-labelledby="lesson-assignments">
          <h2 id="lesson-assignments" className="text-lg font-semibold">
            {t("assignmentsTitle")}
          </h2>
          {assignments.length ? (
            assignments.map((assignment) => (
              <AssignmentCard key={assignment.id} assignment={assignment} lesson={lesson} />
            ))
          ) : (
            <EmptyState
              title={t("noAssignmentsTitle")}
              description={t("noAssignmentsNote")}
              actions={<Button variant="primary" label={t("assign")} onClick={() => setAssigning(true)} />}
            />
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-6">
          <section className={SECTION_CLASS} aria-labelledby="lesson-sentences">
            <h2 id="lesson-sentences" className="text-lg font-semibold">
              {t("sentencesTitle")}
            </h2>
            <ol className={`${CARD_CLASS} divide-y divide-border`}>
              {lesson.keyCueIndexes.map((index) => {
                const cue = lesson.cues[index];
                return cue ? (
                  <li key={index} className="flex min-w-0 gap-3 px-4 py-3 text-sm">
                    <span className="shrink-0 font-mono text-xs text-fg-muted">{formatMs(cue.startMs)}</span>
                    <span className="min-w-0 break-words">{cue.text}</span>
                  </li>
                ) : null;
              })}
            </ol>
          </section>
          <section className={SECTION_CLASS} aria-labelledby="lesson-words">
            <h2 id="lesson-words" className="text-lg font-semibold">
              {t("wordsTitle")}
            </h2>
            {lesson.vocabulary.length ? (
              <ul className={`${CARD_CLASS} divide-y divide-border`}>
                {lesson.vocabulary.map((word) => (
                  <li key={word.id} className="min-w-0 px-4 py-3">
                    <span className="block text-sm">
                      <span className="font-semibold">{word.word}</span>
                      <span className="text-fg-muted"> · {word.meaning}</span>
                    </span>
                    <span className="mt-1 block text-xs break-words text-fg-muted">{word.sentence}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-muted">{t("noWords")}</p>
            )}
          </section>
        </div>
      </div>
      {assigning ? <AssignVideoDialog lesson={lesson} onClose={() => setAssigning(false)} /> : null}
    </div>
  );
}

function AssignmentCard({ assignment, lesson }: { assignment: VideoAssignment; lesson: VideoLesson }) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    tStates = useTranslations("videoLessons.states"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const rows = assignmentRoster(preview.model, assignment, lesson);
  const quiz = findQuiz(preview.model, assignment);
  const done = rows.filter((row) => row.state === STATE.COMPLETED).length;
  const classNames = preview.model.teachingCohorts
    .filter((cohort) => assignment.cohortIds.includes(cohort.id))
    .map((cohort) => cohort.name)
    .join(", ");
  return (
    <article className={CARD_CLASS}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h3 className="font-semibold break-words">{classNames}</h3>
          <p className="mt-1 text-xs text-fg-muted">
            {t("window", {
              opens: formatDateTime(assignment.opensAt, locale),
              due: formatDateTime(assignment.dueAt, locale),
            })}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {assignment.steps.map((step) => tSteps(`${step}.title`)).join(" · ")}
          </p>
          {quiz ? (
            <p className="mt-1 text-xs text-fg-muted">
              {t("quiz")}{" "}
              <Link
                href={STUDIO_ROUTES.studioSession(quiz.id, SESSION_PANELS.RESULTS)}
                className="font-medium text-fg-brand hover:underline"
              >
                {quiz.settings.name}
              </Link>
            </p>
          ) : null}
        </div>
        <span className="text-sm font-semibold">{t("completed", { done, total: rows.length })}</span>
      </header>
      {rows.length ? (
        <ul className="divide-y divide-border">
          {rows.map((row) => {
            const average = dictationAverage(row.progress);
            return (
              <li
                key={row.learner.id}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_7rem_auto]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={row.learner.name} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{row.learner.name}</span>
                    <span className="block text-xs text-fg-muted">
                      {row.state === STATE.COMPLETED && row.progress?.completedAt
                        ? t("completedAt", { date: formatDateTime(row.progress.completedAt, locale) })
                        : row.progress
                          ? t("lastActive", { date: formatDateTime(row.progress.updatedAt, locale) })
                          : t("notOpened")}
                    </span>
                  </span>
                </span>
                <span className="hidden text-xs text-fg-muted sm:block">
                  {t("steps", { done: row.stepsDone, total: assignment.steps.length })}
                  {quiz ? (
                    <span className="block">{t(row.quizDone ? "quizHandedIn" : "quizPending")}</span>
                  ) : null}
                </span>
                <span className="hidden text-xs text-fg-muted sm:block">
                  {average === undefined ? t("noDictation") : t("dictation", { score: Math.round(average) })}
                </span>
                <Badge variant={STATE_BADGES[row.state]} label={tStates(row.state)} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-3 text-sm text-fg-muted">{t("noStudents")}</p>
      )}
    </article>
  );
}
