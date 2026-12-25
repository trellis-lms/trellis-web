"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  quizCandidates,
  videoLessonErrorKey,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { AssignVideoForm, type AssignQuiz, type AssignValues } from "./AssignVideoForm";

/** The assign form over the sample store. */
export function AssignVideoDialog({ lesson, onClose }: { lesson: VideoLesson; onClose: () => void }) {
  const t = useTranslations("videoLessons.assign"),
    tErrors = useTranslations("videoLessons.errors");
  const preview = useInstructorPreview(),
    showToast = useAppToast();
  const [generation] = useState(preview.generation),
    [error, setError] = useState<InstructorError | null>(null);
  const classes = preview.model.teachingCohorts.filter(
    (cohort) => cohort.instructorId === preview.userId && !cohort.personal.archived,
  );
  // A student in two of the classes still gets one lesson.
  const countStudents = (classIds: readonly string[]) =>
    new Set(
      classes
        .filter((cohort) => classIds.includes(cohort.id))
        .flatMap((cohort) => cohort.members.map((member) => member.id)),
    ).size;
  const quizzesFor = (classIds: readonly string[]): AssignQuiz[] =>
    quizCandidates(preview.model, classIds).map((session) => {
      const exam = preview.model.standaloneAssessments.find((item) => item.id === session.assessmentId);
      const title = exam?.revisions.at(-1)?.title;
      // A round is usually named after its exam: the second line only when it says more.
      return {
        id: session.id,
        name: session.settings.name,
        note: title === session.settings.name ? undefined : title,
      };
    });

  function assign({ classIds, quizId, ...values }: AssignValues) {
    const result = preview.applyVideoLesson(
      {
        kind: VIDEO_LESSON_ACTIONS.ASSIGN,
        lessonId: lesson.id,
        cohortIds: classIds,
        ...values,
        ...(quizId ? { quizSessionId: quizId } : {}),
      },
      generation,
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast({ body: t("done", { students: countStudents(classIds) }) });
    onClose();
  }

  return (
    <AssignVideoForm
      title={lesson.title}
      keySentenceCount={lesson.keyCueIndexes.length}
      classes={classes.map(({ id, name, members }) => ({ id, name, students: members.length }))}
      countStudents={countStudents}
      quizzesFor={quizzesFor}
      now={preview.classNow}
      error={error ? tErrors(videoLessonErrorKey(error)) : null}
      onSubmit={assign}
      onClose={onClose}
    />
  );
}
