import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { PARTICIPATION as PS } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  SUBMITTED_STATUSES,
  participantAttempt,
  participantResult,
  participationStatus,
  sessionMaximum,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import {
  VIDEO_PROGRESS_STATES,
  type VideoProgressState,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  dictationAverage,
  isStepDone,
  progressOf,
  progressState,
  quizHandedIn,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";

type Participation = (typeof PS)[keyof typeof PS];

/** How each participation status reads at a glance; a status that needs the teacher is a warning. */
export const PARTICIPATION_BADGES = {
  [PS.NOT_STARTED]: "neutral",
  [PS.IN_PROGRESS]: "info",
  [PS.SUBMITTED]: "info",
  [PS.PENDING]: "warning",
  [PS.READY]: "warning",
  [PS.RELEASED]: "success",
  [PS.RESTRICTED]: "neutral",
  [PS.ABSENT]: "error",
  [PS.INVALIDATED]: "neutral",
  [PS.EXPIRED]: "neutral",
} as const satisfies Record<Participation, string>;

export type LearnerRoundRecord = {
  session: AssessmentSession;
  examTitle: string | undefined;
  className: string | undefined;
  status: Participation;
  submittedAt: string | null;
  /** Present once every answer is scored, released or not: the teacher sees it before the student. */
  score: number | null;
  maximum: number;
};

export type LearnerVideoRecord = {
  assignment: VideoAssignment;
  lesson: VideoLesson;
  classNames: string[];
  state: VideoProgressState;
  stepsDone: number;
  dictation: number | undefined;
  lastAt: string | null;
};

const latest = (values: (string | null | undefined)[]) =>
  values.reduce<string | null>((best, value) => (value && (!best || value > best) ? value : best), null);

/** Everything one student was given across the teacher's classes, newest window first. */
export function learnerRecord(model: InstructorModel, learnerId: string) {
  const cohortName = (id: string | undefined) => model.teachingCohorts.find((c) => c.id === id)?.name;
  const rounds: LearnerRoundRecord[] = model.assessmentSessions
    .flatMap((session) => {
      const p = session.participants.find((row) => row.userId === learnerId);
      if (!p) return [];
      const status = participationStatus(model, session, p);
      const done = SUBMITTED_STATUSES.has(status);
      const result = done && status !== PS.PENDING ? participantResult(model, session, p) : null;
      return [
        {
          session,
          examTitle: model.standaloneAssessments
            .find((exam) => exam.id === session.assessmentId)
            ?.revisions.at(-1)?.title,
          className: cohortName(p.cohortId),
          status,
          submittedAt: done ? (participantAttempt(model, session, p)?.submittedAt ?? null) : null,
          score: result ? result.score : null,
          maximum: sessionMaximum(model, session),
        },
      ];
    })
    .sort((a, b) => (b.session.settings.opensAt ?? "").localeCompare(a.session.settings.opensAt ?? ""));

  const memberOf = new Set(
    model.teachingCohorts.filter((c) => c.members.some((m) => m.id === learnerId)).map((c) => c.id),
  );
  const videos: LearnerVideoRecord[] = model.videoAssignments
    .filter((assignment) => assignment.cohortIds.some((id) => memberOf.has(id)))
    .flatMap((assignment) => {
      const lesson = model.videoLessons.find((item) => item.id === assignment.lessonId);
      if (!lesson) return [];
      const progress = progressOf(model, assignment.id, learnerId);
      return [
        {
          assignment,
          lesson,
          classNames: assignment.cohortIds
            .filter((id) => memberOf.has(id))
            .flatMap((id) => cohortName(id) ?? []),
          state: progressState(assignment, lesson, progress, quizHandedIn(model, assignment, learnerId)),
          stepsDone: assignment.steps.filter((step) => isStepDone(step, lesson, progress)).length,
          dictation: dictationAverage(progress),
          lastAt: progress?.completedAt ?? progress?.updatedAt ?? null,
        },
      ];
    })
    .sort((a, b) => b.assignment.opensAt.localeCompare(a.assignment.opensAt));

  const handedIn = rounds.filter((r) => SUBMITTED_STATUSES.has(r.status));
  const scored = rounds.filter((r) => r.score !== null && r.maximum > 0);
  return {
    rounds,
    videos,
    handedIn: handedIn.length,
    toGrade: rounds.filter((r) => r.status === PS.PENDING).length,
    /** Mean share of the maximum over scored papers, 0..1; null before the first one. */
    share: scored.length
      ? scored.reduce((sum, r) => sum + (r.score ?? 0) / r.maximum, 0) / scored.length
      : null,
    videosDone: videos.filter((v) => v.state === VIDEO_PROGRESS_STATES.COMPLETED).length,
    lastActivity: latest([...rounds.map((r) => r.submittedAt), ...videos.map((v) => v.lastAt)]),
  };
}
export type LearnerRecord = ReturnType<typeof learnerRecord>;
