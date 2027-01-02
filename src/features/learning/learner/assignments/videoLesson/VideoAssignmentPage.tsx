"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  QUIZ_STANDINGS as QUIZ,
  VIDEO_PROGRESS_ACTIONS as PA,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  assignedLesson,
  findQuiz,
  finishedAt,
  isAssignmentComplete,
  progressOf,
  quizRecord,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import { sampleGrading } from "@/entities/learning/videoPractice/videoPractice.sample";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { CancelledLesson } from "./CancelledLesson";
import { LessonWorkspace } from "./LessonWorkspace";

/** A video lesson of the sample store. */
export function VideoAssignmentPage({ assignmentId }: { assignmentId: string }) {
  const t = useTranslations("videoLessons.student"),
    tErrors = useTranslations("videoLessons.errors"),
    showToast = useAppToast(),
    preview = useOptionalInstructorPreview();
  const assignment = preview?.model.videoAssignments.find((item) => item.id === assignmentId);
  const lesson = assignment && preview ? assignedLesson(preview.model, assignment) : undefined;
  const learnerId = preview?.learnerIdentity.id ?? "";
  const cohort = preview?.model.teachingCohorts.find(
    (item) => assignment?.cohortIds.includes(item.id) && item.members.some((m) => m.id === learnerId),
  );
  // Another student's lesson reads as missing, as the backend answers.
  if (!preview || !assignment || !lesson || !cohort)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toAssignments")} href={LEARNING_ROUTES.assignments} />}
      />
    );

  if (assignment.cancelledAt) return <CancelledLesson />;

  const progress = progressOf(preview.model, assignment.id, learnerId);
  const isStepsComplete = isAssignmentComplete(assignment, lesson, progress);
  const quiz = findQuiz(preview.model, assignment);
  const quizWork = quizRecord(preview.model, assignment, learnerId, preview.classNow);
  const isComplete =
    isStepsComplete && (quizWork.standing === QUIZ.NONE || quizWork.standing === QUIZ.HANDED_IN);
  const record = (command: Parameters<typeof preview.recordVideoProgress>[0]) => {
    const result = preview.recordVideoProgress(command);
    if (!result.ok) showToast({ body: tErrors("failure"), tone: TOAST_TONES.ERROR });
    return result.ok;
  };

  return (
    <LessonWorkspace
      id={assignmentId}
      lesson={lesson}
      className={cohort.name}
      keySentenceCount={lesson.keyCueIndexes.length}
      steps={assignment.steps}
      opensAt={assignment.opensAt}
      dueAt={assignment.dueAt}
      now={preview.classNow}
      isOpen={Date.parse(preview.classNow) >= Date.parse(assignment.opensAt)}
      progress={progress}
      outcome={{
        isStepsComplete,
        isComplete,
        isLate: isComplete && isFinishedLate(finishedAt(progress, quizWork), assignment.dueAt),
        isQuizMissed: isStepsComplete && quizWork.standing === QUIZ.MISSED,
      }}
      quiz={quiz ? { id: quiz.id, name: quiz.settings.name } : undefined}
      onWatched={(cueIndex) => record({ assignmentId, kind: PA.WATCH, cueIndex })}
      onRated={(cueIndex, rating) => record({ assignmentId, kind: PA.SHADOW, cueIndex, rating })}
      checkWritten={() => async (answer) => sampleGrading(answer)}
      onWritten={(cueIndex, result) => record({ assignmentId, kind: PA.DICTATE, cueIndex, result })}
      onToggleWord={(wordId) => record({ assignmentId, kind: PA.TOGGLE_WORD, wordId })}
    />
  );
}
