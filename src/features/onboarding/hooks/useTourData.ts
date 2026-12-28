"use client";

import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useFirstRound } from "@/entities/examRounds/examRounds.queries";
import { GUIDE_ROLES, type GuideRole } from "@/entities/guides/guides.constants";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { sessionProgress } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { useTeacherHome } from "@/entities/learning/home/home.queries";
import { useFirstExam } from "@/entities/questionBank/questionBank.queries";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "@/features/learning/studio/shared/preview/InstructorPreviewContext";

/** What the tour steps point at; an absent one skips its step. */
export type TourData = { classId?: string; examId?: string; roundId?: string };

const RELEASABLE_STATES = new Set<string>([SESSION_STATES.OPEN, SESSION_STATES.CLOSED]);

function sampleData({ model, persona, userId }: InstructorContextValue): TourData {
  const classes = model.teachingCohorts.filter(
    (group) =>
      group.instructorId === userId && canReadTeachingCohort(persona, group) && !group.personal.archived,
  );
  const exams = model.standaloneAssessments.filter((exam) => exam.ownerId === userId);
  const examIds = new Set(exams.map((exam) => exam.id));
  // The round with the most to do: papers to mark first, then results ready to release.
  const round = model.assessmentSessions
    .filter((session) => examIds.has(session.assessmentId) && RELEASABLE_STATES.has(session.state))
    .map((session) => ({ session, progress: sessionProgress(model, session) }))
    .filter(({ progress }) => progress.submitted > 0)
    .toSorted((a, b) => b.progress.pending - a.progress.pending || b.progress.ready - a.progress.ready)[0];
  return {
    // The class to share a code from: one with a code still open, otherwise the first.
    classId: (classes.find((group) => group.personal.invitations.length) ?? classes[0])?.id,
    examId: exams[0]?.id,
    roundId: round?.session.id,
  };
}

/** The data of the running tour, from the sample store or the server; undefined while it is read. */
export function useTourData(role: GuideRole): TourData | undefined {
  const preview = useOptionalInstructorPreview();
  const isLive = !preview && role === GUIDE_ROLES.TEACHER;
  const home = useTeacherHome(isLive);
  const isExamsOpen = useIsAreaOpen(AREA_SWITCHES.EXAMS);
  const exam = useFirstExam(isLive && isExamsOpen);
  const round = useFirstRound(isLive && isExamsOpen);
  if (preview) return sampleData(preview);
  if (!isLive) return {};
  // A read that failed only costs the steps that needed it.
  if (home.isPending || (isExamsOpen && (exam.isPending || round.isPending))) return undefined;
  return {
    classId: home.data?.classes.data?.items[0]?.classId,
    examId: exam.data?.items[0]?.id,
    roundId: round.data?.items[0]?.id,
  };
}
