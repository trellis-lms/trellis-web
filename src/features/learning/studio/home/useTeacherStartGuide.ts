"use client";
import { useMe } from "@/entities/auth/auth.queries";
import { useFirstRound } from "@/entities/examRounds/examRounds.queries";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { isStartGuideHidden, START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import type { TeacherHome } from "@/entities/learning/home/home.types";
import { useFirstExam } from "@/entities/questionBank/questionBank.queries";
import { useVideoLessonTotals } from "@/entities/videoLessons/videoLessons.queries";
import { useGuideHidden } from "@/features/learning/shared/onboarding/useGuideHidden";
import { teacherExams } from "../assessments/catalog/examCatalog.utils";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "../shared/preview/InstructorPreviewContext";
import { teacherSteps, type TeacherProgress, type TeacherStep } from "./teacherStartGuide.steps";

export type TeacherGuide = { steps: TeacherStep[]; onHide: () => void };

function sampleProgress(preview: InstructorContextValue): TeacherProgress {
  const classes = preview.model.teachingCohorts.filter(
    (group) => canReadTeachingCohort(preview.persona, group) && !group.personal.archived,
  );
  const exams = teacherExams(preview.model, preview.userId);
  return {
    hasClass: classes.length > 0,
    hasStudent: classes.some((group) => group.members.length > 0),
    hasExam: exams.length > 0,
    hasRound: exams.some((exam) => exam.rounds.length > 0),
    hasLesson: preview.model.videoLessons.some((lesson) => lesson.ownerId === preview.userId),
    classId: classes[0]?.id,
    examId: exams[0]?.exam.id,
  };
}

/**
 * The getting-started card, or null once hidden or finished. Ticked off from the sample store where
 * one is mounted, else from the server; nothing shows until every step is known.
 */
export function useTeacherStartGuide(home: TeacherHome): TeacherGuide | null {
  const preview = useOptionalInstructorPreview();
  const { isHidden, hide } = useGuideHidden(START_GUIDE_ROLES.TEACHER, useMe().data?.id ?? "");
  const isAsked = !preview && !isHidden;
  const exam = useFirstExam(isAsked);
  const round = useFirstRound(isAsked);
  const lessons = useVideoLessonTotals(isAsked);
  const classes = home.classes.data;

  let progress: TeacherProgress;
  let onHide = hide;
  if (preview) {
    if (isStartGuideHidden(preview.model, START_GUIDE_ROLES.TEACHER, preview.userId)) return null;
    progress = sampleProgress(preview);
    onHide = () => preview.hideStartGuide(START_GUIDE_ROLES.TEACHER);
  } else {
    if (isHidden || !classes || !exam.data || !round.data || !lessons.data) return null;
    progress = {
      hasClass: (classes.total ?? 0) > 0,
      hasStudent: (classes.students ?? 0) > 0,
      hasExam: exam.data.items.length > 0,
      hasRound: round.data.items.length > 0,
      hasLesson: lessons.data.lessons > 0,
      classId: classes.items[0]?.classId,
      examId: exam.data.items[0]?.id,
    };
  }
  const steps = teacherSteps(progress);
  return steps.some((step) => !step.done) ? { steps, onHide } : null;
}
