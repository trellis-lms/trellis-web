import type { LearnerRound } from "@/entities/learning/assessment/learnerRounds.selectors";
import {
  LEARNER_ROUND_KINDS,
  LEARNER_ROUND_STATUSES as ROUND,
} from "@/entities/learning/assessment/learnerRounds.constants";
import { INSTRUCTOR_ERRORS } from "../model/instructor.constants";
import type { InstructorError, InstructorModel } from "../model/instructor.types";
import type { TeachingCohort } from "../groups/teachingGroups.types";
import {
  VIDEO_PROGRESS_STATES as STATE,
  VIDEO_STEPS,
  type VideoProgressState,
  type VideoStep,
} from "./videoLessons.constants";
import type { VideoAssignment, VideoLesson, VideoProgress } from "./videoLessons.types";

const PERCENT = 100;
const VIDEO_ERROR_KEYS: readonly string[] = Object.values(INSTRUCTOR_ERRORS);

export type VideoLessonErrorKey = (typeof INSTRUCTOR_ERRORS)[keyof typeof INSTRUCTOR_ERRORS];

/** The video commands only answer with the generic instructor errors; other families fall back to a failure. */
export function videoLessonErrorKey(error: InstructorError): VideoLessonErrorKey {
  return VIDEO_ERROR_KEYS.includes(error) ? (error as VideoLessonErrorKey) : INSTRUCTOR_ERRORS.FAILURE;
}

export function findVideoLesson(model: InstructorModel, lessonId: string): VideoLesson | undefined {
  return model.videoLessons.find((lesson) => lesson.id === lessonId);
}

export function progressOf(
  model: InstructorModel,
  assignmentId: string,
  learnerId: string,
): VideoProgress | undefined {
  return model.videoProgress.find(
    (item) => item.assignmentId === assignmentId && item.learnerId === learnerId,
  );
}

/** A step is done once the student has worked through every key sentence in it. */
export function isStepDone(
  step: VideoStep,
  lesson: VideoLesson,
  progress: VideoProgress | undefined,
): boolean {
  if (!progress) return false;
  const done =
    step === VIDEO_STEPS.WATCH
      ? (index: number) => progress.watchedCueIndexes.includes(index)
      : step === VIDEO_STEPS.SHADOW
        ? (index: number) => progress.shadowedCueIndexes.includes(index)
        : (index: number) => progress.dictation[String(index)] !== undefined;
  return lesson.keyCueIndexes.every(done);
}

export function isAssignmentComplete(
  assignment: VideoAssignment,
  lesson: VideoLesson,
  progress: VideoProgress | undefined,
): boolean {
  return assignment.steps.every((step) => isStepDone(step, lesson, progress));
}

/** Mean of the best dictation score of each key sentence the student wrote, or undefined before any. */
export function dictationAverage(progress: VideoProgress | undefined): number | undefined {
  const scores = Object.values(progress?.dictation ?? {});
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined;
}

export function progressState(
  assignment: VideoAssignment,
  lesson: VideoLesson,
  progress: VideoProgress | undefined,
): VideoProgressState {
  if (progress?.completedAt || isAssignmentComplete(assignment, lesson, progress)) return STATE.COMPLETED;
  return progress ? STATE.STARTED : STATE.NOT_STARTED;
}

export type VideoRosterRow = {
  learner: { id: string; name: string };
  cohort: TeachingCohort;
  progress: VideoProgress | undefined;
  state: VideoProgressState;
  stepsDone: number;
};

/** Every student of the assigned classes, once each, with where they stand. */
export function assignmentRoster(
  model: InstructorModel,
  assignment: VideoAssignment,
  lesson: VideoLesson,
): VideoRosterRow[] {
  const seen = new Set<string>();
  return model.teachingCohorts
    .filter((cohort) => assignment.cohortIds.includes(cohort.id))
    .flatMap((cohort) => cohort.members.map((learner) => ({ learner, cohort })))
    .filter(({ learner }) => (seen.has(learner.id) ? false : (seen.add(learner.id), true)))
    .map(({ learner, cohort }) => {
      const progress = progressOf(model, assignment.id, learner.id);
      return {
        learner,
        cohort,
        progress,
        state: progressState(assignment, lesson, progress),
        stepsDone: assignment.steps.filter((step) => isStepDone(step, lesson, progress)).length,
      };
    });
}

export type VideoLessonFigures = {
  assignments: number;
  students: number;
  completed: number;
  /** Whole percent of assigned students who finished, or undefined when nobody was assigned. */
  completionRate: number | undefined;
};

export function lessonFigures(model: InstructorModel, lesson: VideoLesson): VideoLessonFigures {
  const assignments = model.videoAssignments.filter((assignment) => assignment.lessonId === lesson.id);
  const rows = assignments.flatMap((assignment) => assignmentRoster(model, assignment, lesson));
  const completed = rows.filter((row) => row.state === STATE.COMPLETED).length;
  return {
    assignments: assignments.length,
    students: rows.length,
    completed,
    completionRate: rows.length ? Math.round((completed / rows.length) * PERCENT) : undefined,
  };
}

export function assignmentsForCohort(model: InstructorModel, cohortId: string): VideoAssignment[] {
  return model.videoAssignments.filter((assignment) => assignment.cohortIds.includes(cohortId));
}

/**
 * The video lessons given to the student's classes, shaped like exam rounds so both share one list.
 * Late work still counts, so a lesson past its due date stays to do rather than missed.
 */
export function learnerVideoRounds(
  model: InstructorModel,
  learnerId: string,
  nowIso: string,
): LearnerRound[] {
  const now = Date.parse(nowIso);
  return model.videoAssignments.flatMap((assignment): LearnerRound[] => {
    const lesson = findVideoLesson(model, assignment.lessonId);
    const cohort = model.teachingCohorts.find(
      (item) => assignment.cohortIds.includes(item.id) && item.members.some((m) => m.id === learnerId),
    );
    if (!lesson || !cohort) return [];
    const progress = progressOf(model, assignment.id, learnerId);
    const state = progressState(assignment, lesson, progress);
    const status =
      state === STATE.COMPLETED
        ? ROUND.HANDED_IN
        : now < Date.parse(assignment.opensAt)
          ? ROUND.UPCOMING
          : state === STATE.STARTED
            ? ROUND.IN_PROGRESS
            : ROUND.TO_DO;
    const completedAt = progress?.completedAt;
    return [
      {
        id: assignment.id,
        kind: LEARNER_ROUND_KINDS.VIDEO,
        name: lesson.title,
        examTitle: lesson.channel,
        classId: cohort.id,
        className: cohort.name,
        opensAt: assignment.opensAt,
        closesAt: "",
        dueAt: assignment.dueAt,
        status,
        ...(completedAt ? { submittedAt: completedAt } : {}),
      },
    ];
  });
}
