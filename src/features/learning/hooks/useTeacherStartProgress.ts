"use client";

import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { useFirstRound } from "@/entities/examRounds/examRounds.queries";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { useTeacherHome } from "@/entities/learning/home/home.queries";
import type { TeacherHome } from "@/entities/learning/home/home.types";
import { useFirstExam } from "@/entities/questionBank/questionBank.queries";
import { useVideoLessonTotals } from "@/entities/videoLessons/videoLessons.queries";
import { teacherExams } from "../studio/assessments/catalog/examCatalog.utils";
import { teacherSteps, type TeacherProgress } from "../studio/home/teacherStartGuide.steps";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "../studio/shared/preview/InstructorPreviewContext";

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

/** Like the student's: undefined until every step is known. */
export function useTeacherStartProgress(
  home: TeacherHome | undefined,
  isAsked: boolean,
): TeacherProgress | undefined {
  const preview = useOptionalInstructorPreview();
  const { closed } = useAreaSwitches();
  const isLive = !preview && isAsked;
  // As for the student: what `teacherSteps` drops is neither read nor waited for.
  const needsClasses = !closed.has(AREA_SWITCHES.CLASSES),
    needsExams = !closed.has(AREA_SWITCHES.EXAMS),
    needsLessons = !closed.has(AREA_SWITCHES.VIDEO);
  const exam = useFirstExam(isLive && needsExams);
  const round = useFirstRound(isLive && needsExams);
  const lessons = useVideoLessonTotals(isLive && needsLessons);
  const classes = home?.classes.data;
  if (!isAsked) return undefined;
  if (preview) return sampleProgress(preview);
  if (
    (needsClasses && !classes) ||
    (needsExams && (!exam.data || !round.data)) ||
    (needsLessons && !lessons.data)
  )
    return undefined;
  return {
    hasClass: (classes?.total ?? 0) > 0,
    hasStudent: (classes?.students ?? 0) > 0,
    hasExam: (exam.data?.items.length ?? 0) > 0,
    hasRound: (round.data?.items.length ?? 0) > 0,
    hasLesson: (lessons.data?.lessons ?? 0) > 0,
    classId: classes?.items[0]?.classId,
    examId: exam.data?.items[0]?.id,
  };
}

/** Whether every step is ticked, for where the card itself is not on screen. */
export function useIsTeacherStartDone(isAsked: boolean): boolean | undefined {
  const home = useTeacherHome(isAsked);
  const progress = useTeacherStartProgress(home.data, isAsked);
  const { closed } = useAreaSwitches();
  if (home.isError) return false;
  return progress && teacherSteps(progress, closed).every((step) => step.done);
}
