"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import {
  dictationAverage,
  sentencesDone,
  type RosterStanding,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import {
  VIDEO_LESSON_ACTIONS,
  VIDEO_STEP_ORDER,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import { isOfArchivedClassesOnly } from "@/entities/instructor/videoLessons/videoLessons.changes";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDate, formatDateTime, formatList } from "@/shared/lib/format";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { RemindDialog } from "../../shared/reminders/RemindDialog";
import { RosterView } from "./RosterView";
import { StudentResultDrawer } from "./StudentResultDrawer";
import { REMINDED_STATUSES } from "./videoLessonDetail.constants";

type Props = {
  assignment: VideoAssignment;
  lesson: VideoLesson;
  rows: readonly RosterStanding[];
  quiz: AssessmentSession | undefined;
};

/** The roster of a sample assignment, with what each student did in every step. */
export function AssignmentRoster({ assignment, lesson, rows, quiz }: Props) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    tRemind = useTranslations("teaching.remind"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [openId, setOpenId] = useState<string | null>(null);
  const [reminding, setReminding] = useState(false);
  // Nobody is reminded of an assignment that was taken back, or of archived classes only.
  const isHistory = assignment.cancelledAt || isOfArchivedClassesOnly(preview.model, assignment);
  const toRemind = isHistory ? [] : rows.filter((row) => REMINDED_STATUSES.has(row.status));
  const open = rows.find((row) => row.learner.id === openId);
  const total = lesson.keyCueIndexes.length;

  return (
    <>
      <RosterView
        columns={[
          ...VIDEO_STEP_ORDER.map((step) => ({ key: step, label: tSteps(`${step}.title`) })),
          { key: "score", label: t("columns.score") },
        ]}
        total={rows.length}
        rows={rows.map((row) => {
          const average = dictationAverage(row.progress);
          return {
            id: row.learner.id,
            name: row.learner.name,
            note: row.progress
              ? t("lastActive", {
                  date: formatDate(
                    row.finishedAt ?? row.progress.completedAt ?? row.progress.updatedAt,
                    locale,
                  ),
                })
              : t("notOpened"),
            status: row.status,
            quiz: row.quiz,
            figures: [
              ...VIDEO_STEP_ORDER.map((step) =>
                assignment.steps.includes(step)
                  ? `${sentencesDone(step, lesson, row.progress)}/${total}`
                  : t("notAsked"),
              ),
              average === undefined ? t("tiles.none") : `${Math.round(average)}%`,
            ],
            isUntouched: !row.progress,
          };
        })}
        quiz={quiz ? { id: quiz.id, name: quiz.settings.name } : undefined}
        remindCount={toRemind.length}
        onRemind={() => setReminding(true)}
        onOpen={setOpenId}
      />
      {open ? (
        <StudentResultDrawer
          student={{ name: open.learner.name, status: open.status, quiz: open.quiz }}
          activity={
            open.progress
              ? t("lastActive", { date: formatDateTime(open.progress.updatedAt, locale) })
              : t("notOpened")
          }
          lesson={lesson}
          steps={assignment.steps}
          progress={open.progress}
          savedWords={formatList(
            lesson.vocabulary
              .filter((word) => open.progress?.savedWordIds.includes(word.id))
              .map((word) => word.word),
            locale,
          )}
          studentHref={STUDIO_ROUTES.studioLearner(open.learner.id)}
          onClose={() => setOpenId(null)}
        />
      ) : null}
      {reminding ? (
        <RemindDialog
          recipients={toRemind.map((row) => row.learner)}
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
            )
          }
          onClose={() => setReminding(false)}
        />
      ) : null}
    </>
  );
}
