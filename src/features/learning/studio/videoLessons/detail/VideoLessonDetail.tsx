"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useRouter } from "@/i18n/navigation";
import {
  ROSTER_STATUSES,
  VIDEO_LESSON_ACTIONS,
  VIDEO_PROGRESS_STATES,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  assignedLesson,
  assignmentStandings,
  classDictationAverage,
  findQuiz,
  findVideoLesson,
  sentenceFigures,
  videoLessonErrorKey,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { isOfArchivedClassesOnly } from "@/entities/instructor/videoLessons/videoLessons.changes";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { AssignmentActions } from "./AssignmentActions";
import type { ChangeOutcome } from "./assignmentChange.types";
import { AssignmentReport } from "./AssignmentReport";
import { AssignmentRoster } from "./AssignmentRoster";
import { LessonPage } from "./LessonPage";
import { REMINDED_STATUSES } from "./videoLessonDetail.constants";

// Loaded on its own so pages that never need it stay light.
const AssignVideoDialog = dynamic(
  () => import("./AssignVideoDialog").then((module) => module.AssignVideoDialog),
  { loading: () => null },
);

/** One lesson: who to remind, which sentences to teach again, and what the lesson is made of. */
export function VideoLessonDetail({
  lessonId,
  opensAssign = false,
}: {
  lessonId: string;
  /** Straight from saving: the teacher asked to assign, so the dialog is already open. */
  opensAssign?: boolean;
}) {
  const t = useTranslations("videoLessons.detail"),
    preview = useInstructorPreview();
  const router = useRouter();
  const [assigning, setAssigning] = useState(opensAssign);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const lesson = findVideoLesson(preview.model, lessonId);
  if (!lesson || lesson.ownerId !== preview.userId)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toList")} href={STUDIO_ROUTES.studioVideoLessons} />}
      />
    );
  const assignments = preview.model.videoAssignments.filter((item) => item.lessonId === lesson.id);
  const current =
    assignments.find((item) => item.id === pickedId) ??
    assignments.find((item) => !item.cancelledAt) ??
    assignments[0];

  return (
    <>
      <LessonPage
        lesson={{ ...lesson, hasUnsavedEdits: lesson.pending !== undefined }}
        onAssign={() => setAssigning(true)}
        report={
          current ? (
            <AssignmentView
              // A new assignment starts with its drawer and dialog closed.
              key={current.id}
              assignment={current}
              assignments={assignments}
              lesson={assignedLesson(preview.model, current) ?? lesson}
              onPick={setPickedId}
            />
          ) : null
        }
      />
      {assigning && !lesson.isDraft ? (
        <AssignVideoDialog
          lesson={lesson}
          onClose={() => {
            setAssigning(false);
            // Otherwise a reload would open the dialog again.
            if (opensAssign) router.replace(STUDIO_ROUTES.studioVideoLesson(lesson.id));
          }}
        />
      ) : null}
    </>
  );
}

function AssignmentView({
  assignment,
  assignments,
  lesson,
  onPick,
}: {
  assignment: VideoAssignment;
  assignments: readonly VideoAssignment[];
  lesson: VideoLesson;
  onPick: (id: string) => void;
}) {
  const preview = useInstructorPreview(),
    tErrors = useTranslations("videoLessons.errors");
  const { model, classNow } = preview;
  const { cancelledAt } = assignment;
  // A cancelled assignment is read as it stood then.
  const rows = assignmentStandings(model, assignment, lesson, cancelledAt ?? classNow);
  const classNames = (item: VideoAssignment) =>
    model.teachingCohorts.filter((cohort) => item.cohortIds.includes(cohort.id)).map((cohort) => cohort.name);
  const isChangeable = !cancelledAt && !isOfArchivedClassesOnly(model, assignment);
  const change = (
    command:
      | { kind: typeof VIDEO_LESSON_ACTIONS.CHANGE_DUE; dueAt: string }
      | { kind: typeof VIDEO_LESSON_ACTIONS.CANCEL },
  ): Promise<ChangeOutcome> => {
    const result = preview.applyVideoLesson(
      { ...command, lessonId: assignment.lessonId, assignmentId: assignment.id },
      preview.generation,
    );
    return Promise.resolve(
      result.ok ? { ok: true } : { ok: false, reason: tErrors(videoLessonErrorKey(result.error)) },
    );
  };
  return (
    <AssignmentReport
      assignment={{ ...assignment, classNames: classNames(assignment), isCancelled: Boolean(cancelledAt) }}
      choices={assignments.map((item) => ({
        id: item.id,
        dueAt: item.dueAt,
        classNames: classNames(item),
        isCancelled: Boolean(item.cancelledAt),
      }))}
      actions={
        !isChangeable ? undefined : (
          <AssignmentActions
            title={lesson.title}
            opensAt={assignment.opensAt}
            dueAt={assignment.dueAt}
            started={rows.filter((row) => row.progress).length}
            students={rows.length}
            now={classNow}
            onChangeDue={(dueAt) => change({ kind: VIDEO_LESSON_ACTIONS.CHANGE_DUE, dueAt })}
            onCancel={() => change({ kind: VIDEO_LESSON_ACTIONS.CANCEL })}
          />
        )
      }
      onPick={onPick}
      now={classNow}
      isPinned={assignment.pinned !== undefined}
      lesson={lesson}
      figures={{
        completed: rows.filter((row) => row.state === VIDEO_PROGRESS_STATES.COMPLETED).length,
        students: rows.length,
        working: rows.filter((row) => row.status === ROSTER_STATUSES.STARTED).length,
        toRemind: isChangeable ? rows.filter((row) => REMINDED_STATUSES.has(row.status)).length : 0,
        dictation: classDictationAverage(rows),
      }}
      sentences={sentenceFigures(lesson, rows)}
      savedCounts={
        new Map(
          lesson.vocabulary.map((word) => [
            word.id,
            rows.filter((row) => row.progress?.savedWordIds.includes(word.id)).length,
          ]),
        )
      }
      roster={
        <AssignmentRoster
          assignment={assignment}
          lesson={lesson}
          rows={rows}
          quiz={findQuiz(model, assignment)}
        />
      }
    />
  );
}
