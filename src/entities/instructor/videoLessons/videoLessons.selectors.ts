import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import type { LearnerRound } from "@/entities/learning/assessment/learnerRounds.selectors";
import {
  LEARNER_ROUND_KINDS,
  LEARNER_ROUND_STATUSES as ROUND,
} from "@/entities/learning/assessment/learnerRounds.constants";
import { EXERCISE_OUTCOME } from "@/entities/learning/videoPractice/videoPractice.constants";
import { SELF_RATINGS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { INSTRUCTOR_ERRORS } from "../model/instructor.constants";
import { SESSION_STATES } from "../sessions/assessmentSession.constants";
import {
  SUBMITTED_STATUSES,
  participantAttempt,
  participationStatus,
} from "../sessions/assessmentSession.selectors";
import type { AssessmentSession } from "../sessions/assessmentSession.types";
import type { InstructorError, InstructorModel } from "../model/instructor.types";
import type { TeachingCohort } from "../groups/teachingGroups.types";
import {
  QUIZ_STANDINGS as QUIZ,
  ROSTER_ORDER,
  ROSTER_STATUSES as ROSTER,
  STEP_SECONDS_PER_SENTENCE,
  VIDEO_PROGRESS_STATES as STATE,
  VIDEO_STEPS,
  WEAK_SENTENCE_MIN_STUDENTS,
  WEAK_SENTENCE_MIN_WEAK,
  type QuizStanding,
  type RosterStatus,
  type VideoProgressState,
  type VideoLessonError,
  type VideoStep,
  VIDEO_LESSON_ERRORS,
} from "./videoLessons.constants";
import type { VideoAssignment, VideoLesson, VideoLessonDraft, VideoProgress } from "./videoLessons.types";

const PERCENT = 100;
const SECONDS_PER_MINUTE = 60;
const QUIZ_EXCLUDED_STATES: ReadonlySet<string> = new Set([
  SESSION_STATES.CANCELLED,
  SESSION_STATES.ARCHIVED,
  SESSION_STATES.CLOSED,
]);
const QUIZ_ENDED_STATES: ReadonlySet<string> = new Set([SESSION_STATES.CLOSED, SESSION_STATES.ARCHIVED]);
const VIDEO_ERROR_KEYS: readonly string[] = [
  ...Object.values(INSTRUCTOR_ERRORS),
  ...Object.values(VIDEO_LESSON_ERRORS),
];

export type VideoLessonErrorKey =
  (typeof INSTRUCTOR_ERRORS)[keyof typeof INSTRUCTOR_ERRORS] | VideoLessonError;

/** The video commands answer with the generic errors and their own; other families fall back to a failure. */
export function videoLessonErrorKey(error: InstructorError): VideoLessonErrorKey {
  return VIDEO_ERROR_KEYS.includes(error) ? (error as VideoLessonErrorKey) : INSTRUCTOR_ERRORS.FAILURE;
}

export function findVideoLesson(model: InstructorModel, lessonId: string): VideoLesson | undefined {
  return model.videoLessons.find((lesson) => lesson.id === lessonId);
}

/** Only what the lesson teaches, without the record around it. */
export function contentOf(lesson: VideoLesson): VideoLessonDraft {
  const {
    id: _id,
    ownerId: _ownerId,
    isDraft: _isDraft,
    pending: _pending,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    revision: _revision,
    ...content
  } = lesson;
  return content;
}

/** The lesson as the assigned classes see it: the version they were given, even after the teacher saved a newer one. */
export function assignedLesson(model: InstructorModel, assignment: VideoAssignment): VideoLesson | undefined {
  const lesson = findVideoLesson(model, assignment.lessonId);
  return lesson && assignment.pinned ? { ...lesson, ...assignment.pinned } : lesson;
}

/** Students with steps of the lesson still to do, over every assignment of it. */
export function studentsWorkingOn(model: InstructorModel, lesson: VideoLesson, nowIso: string): number {
  const ids = model.videoAssignments
    .filter((item) => item.lessonId === lesson.id && !item.cancelledAt)
    .flatMap((item) => assignmentRoster(model, item, assignedLesson(model, item) ?? lesson, nowIso))
    .filter((row) => !row.isStepsComplete)
    .map((row) => row.learner.id);
  return new Set(ids).size;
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

/** Whether the student has worked through one key sentence in a step. */
export function isSentenceDone(
  step: VideoStep,
  cueIndex: number,
  progress: VideoProgress | undefined,
): boolean {
  if (!progress) return false;
  if (step === VIDEO_STEPS.WATCH) return progress.watchedCueIndexes.includes(cueIndex);
  return (step === VIDEO_STEPS.SHADOW ? progress.spoken : progress.written)[String(cueIndex)] !== undefined;
}

export function sentencesDone(
  step: VideoStep,
  lesson: Pick<VideoLessonDraft, "keyCueIndexes">,
  progress: VideoProgress | undefined,
): number {
  return lesson.keyCueIndexes.filter((index) => isSentenceDone(step, index, progress)).length;
}

/** A step is done once the student has worked through every key sentence in it. */
export function isStepDone(
  step: VideoStep,
  lesson: Pick<VideoLessonDraft, "keyCueIndexes">,
  progress: VideoProgress | undefined,
): boolean {
  return sentencesDone(step, lesson, progress) === lesson.keyCueIndexes.length;
}

/** Said with a "hard", or never written down well enough: the sentence did not stick with this student. */
export function isSentenceWeak(cueIndex: number, progress: VideoProgress | undefined): boolean {
  const key = String(cueIndex);
  const written = progress?.written[key];
  return (
    progress?.spoken[key]?.rating === SELF_RATINGS.HARD ||
    (written !== undefined && written.best < EXERCISE_OUTCOME.DICTATION_SHAKY_FROM)
  );
}

/** Rounded up to whole minutes; an estimate, and shown as one. */
export function estimatedMinutes(sentenceCount: number, steps: readonly VideoStep[]): number {
  const seconds = steps.reduce((sum, step) => sum + STEP_SECONDS_PER_SENTENCE[step], 0) * sentenceCount;
  return Math.ceil(seconds / SECONDS_PER_MINUTE);
}

export function isAssignmentComplete(
  assignment: Pick<VideoAssignment, "steps">,
  lesson: Pick<VideoLessonDraft, "keyCueIndexes">,
  progress: VideoProgress | undefined,
): boolean {
  return assignment.steps.every((step) => isStepDone(step, lesson, progress));
}

/** Mean of the best dictation score of each key sentence the student wrote, or undefined before any. */
export function dictationAverage(progress: VideoProgress | undefined): number | undefined {
  const scores = Object.values(progress?.written ?? {}).map((item) => item.best);
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined;
}

/** The mean of every student's own average, or undefined before anybody wrote a sentence. */
export function classDictationAverage(rows: readonly Pick<VideoRosterRow, "progress">[]): number | undefined {
  const averages = rows.flatMap((row) => dictationAverage(row.progress) ?? []);
  return averages.length ? averages.reduce((sum, value) => sum + value, 0) / averages.length : undefined;
}

const quizSettles = (standing: QuizStanding) => standing === QUIZ.NONE || standing === QUIZ.HANDED_IN;

export function progressState(
  assignment: VideoAssignment,
  lesson: VideoLesson,
  progress: VideoProgress | undefined,
  quiz: QuizStanding,
): VideoProgressState {
  if (isStepsComplete(assignment, lesson, progress) && quizSettles(quiz)) return STATE.COMPLETED;
  return progress ? STATE.STARTED : STATE.NOT_STARTED;
}

/** Finishing the steps counts from the day it happened, even if the lesson changed after it. */
function isStepsComplete(
  assignment: VideoAssignment,
  lesson: VideoLesson,
  progress: VideoProgress | undefined,
): boolean {
  return Boolean(progress?.completedAt) || isAssignmentComplete(assignment, lesson, progress);
}

/** Exam rounds that cover every given class and still take hand-ins: what a video lesson may end with. */
export function quizCandidates(model: InstructorModel, cohortIds: readonly string[]): AssessmentSession[] {
  return model.assessmentSessions.filter(
    (session) =>
      !QUIZ_EXCLUDED_STATES.has(session.state) &&
      cohortIds.length > 0 &&
      cohortIds.every((id) => session.participants.some((p) => p.cohortId === id)),
  );
}

/** The exam the lesson ends with. A cancelled one asks nothing of anybody, so it reads as no exam. */
export function findQuiz(model: InstructorModel, assignment: VideoAssignment): AssessmentSession | undefined {
  return model.assessmentSessions.find(
    (session) => session.id === assignment.quizSessionId && session.state !== SESSION_STATES.CANCELLED,
  );
}

export type QuizRecord = { standing: QuizStanding; submittedAt?: string };

export function quizRecord(
  model: InstructorModel,
  assignment: VideoAssignment,
  learnerId: string,
  nowIso: string,
): QuizRecord {
  const quiz = findQuiz(model, assignment);
  if (!quiz) return { standing: QUIZ.NONE };
  const participant = quiz.participants.find((p) => p.userId === learnerId);
  // A draft reads its students when it opens. After that, a student without a seat was never given the paper.
  if (!participant) return { standing: quiz.state === SESSION_STATES.DRAFT ? QUIZ.WAITING : QUIZ.NONE };
  if (SUBMITTED_STATUSES.has(participationStatus(model, quiz, participant))) {
    const submittedAt = participantAttempt(model, quiz, participant)?.submittedAt;
    return { standing: QUIZ.HANDED_IN, ...(submittedAt ? { submittedAt } : {}) };
  }
  const { closesAt } = quiz.settings;
  const isOver =
    participant.invalidated ||
    QUIZ_ENDED_STATES.has(quiz.state) ||
    (closesAt !== "" && Date.parse(nowIso) >= Date.parse(closesAt));
  return { standing: isOver ? QUIZ.MISSED : QUIZ.WAITING };
}

/** When the lesson was really finished: the last of its steps and its exam. */
export function finishedAt(progress: VideoProgress | undefined, quiz: QuizRecord): string | undefined {
  return [progress?.completedAt, quiz.submittedAt]
    .filter((at) => at !== undefined)
    .toSorted((a, b) => Date.parse(a) - Date.parse(b))
    .at(-1);
}

export type VideoRosterRow = {
  learner: { id: string; name: string };
  cohort: TeachingCohort;
  progress: VideoProgress | undefined;
  state: VideoProgressState;
  stepsDone: number;
  /** Every step is done, whatever happened to the exam. */
  isStepsComplete: boolean;
  quiz: QuizStanding;
  /** Set once the lesson is completed. */
  finishedAt: string | undefined;
};

/** Every student of the assigned classes, once each, with where they stand. */
export function assignmentRoster(
  model: InstructorModel,
  assignment: VideoAssignment,
  lesson: VideoLesson,
  nowIso: string,
): VideoRosterRow[] {
  const seen = new Set<string>();
  return model.teachingCohorts
    .filter((cohort) => assignment.cohortIds.includes(cohort.id))
    .flatMap((cohort) => cohort.members.map((learner) => ({ learner, cohort })))
    .filter(({ learner }) => (seen.has(learner.id) ? false : (seen.add(learner.id), true)))
    .map(({ learner, cohort }) => {
      const progress = progressOf(model, assignment.id, learner.id);
      const quiz = quizRecord(model, assignment, learner.id, nowIso);
      const state = progressState(assignment, lesson, progress, quiz.standing);
      return {
        learner,
        cohort,
        progress,
        state,
        quiz: quiz.standing,
        isStepsComplete: isStepsComplete(assignment, lesson, progress),
        finishedAt: state === STATE.COMPLETED ? finishedAt(progress, quiz) : undefined,
        stepsDone: assignment.steps.filter((step) => isStepDone(step, lesson, progress)).length,
      };
    });
}

/** The roster's word for a student: their progress against the due date. */
export function rosterStatus(row: VideoRosterRow, assignment: VideoAssignment, nowIso: string): RosterStatus {
  if (row.state === STATE.COMPLETED)
    return isFinishedLate(row.finishedAt, assignment.dueAt) ? ROSTER.COMPLETED_LATE : ROSTER.COMPLETED;
  // Nothing is left for the student to do, so this is not "overdue": a reminder could not help.
  if (row.isStepsComplete && row.quiz === QUIZ.MISSED) return ROSTER.QUIZ_MISSED;
  if (Date.parse(nowIso) > Date.parse(assignment.dueAt)) return ROSTER.OVERDUE;
  return row.state === STATE.STARTED ? ROSTER.STARTED : ROSTER.NOT_STARTED;
}

export type RosterStanding = VideoRosterRow & { status: RosterStatus };

/** The roster with the students to remind first, then by name. */
export function assignmentStandings(
  model: InstructorModel,
  assignment: VideoAssignment,
  lesson: VideoLesson,
  nowIso: string,
): RosterStanding[] {
  return assignmentRoster(model, assignment, lesson, nowIso)
    .map((row) => ({ ...row, status: rosterStatus(row, assignment, nowIso) }))
    .toSorted(
      (a, b) =>
        ROSTER_ORDER.indexOf(a.status) - ROSTER_ORDER.indexOf(b.status) ||
        a.learner.name.localeCompare(b.learner.name),
    );
}

export type SentenceFigures = {
  cueIndex: number;
  /** Students who said or wrote the sentence. */
  practised: number;
  hard: number;
  weak: number;
  /** Mean of the best scores, or undefined before anybody wrote it. */
  dictation: number | undefined;
};

/** How the class did on each key sentence, in the order of the video. */
export function sentenceFigures(lesson: VideoLesson, rows: readonly VideoRosterRow[]): SentenceFigures[] {
  return lesson.keyCueIndexes.map((cueIndex) => {
    const key = String(cueIndex);
    const practised = rows.filter(
      ({ progress }) => progress?.spoken[key] !== undefined || progress?.written[key] !== undefined,
    );
    const scores = practised.flatMap(({ progress }) => progress?.written[key]?.best ?? []);
    return {
      cueIndex,
      practised: practised.length,
      hard: practised.filter(({ progress }) => progress?.spoken[key]?.rating === SELF_RATINGS.HARD).length,
      weak: practised.filter(({ progress }) => isSentenceWeak(cueIndex, progress)).length,
      dictation: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined,
    };
  });
}

/** The sentences worth teaching again: enough students tried them, and the largest share did badly. */
export function weakSentences(figures: readonly SentenceFigures[]): SentenceFigures[] {
  return figures
    .filter((item) => item.practised >= WEAK_SENTENCE_MIN_STUDENTS && item.weak >= WEAK_SENTENCE_MIN_WEAK)
    .toSorted(
      (a, b) =>
        b.weak / b.practised - a.weak / a.practised || (a.dictation ?? PERCENT) - (b.dictation ?? PERCENT),
    );
}

export type VideoLessonFigures = {
  assignments: number;
  students: number;
  completed: number;
  /** Whole percent of assigned students who finished, or undefined when nobody was assigned. */
  completionRate: number | undefined;
};

export function lessonFigures(
  model: InstructorModel,
  lesson: VideoLesson,
  nowIso: string,
): VideoLessonFigures {
  const assignments = model.videoAssignments.filter(
    (assignment) => assignment.lessonId === lesson.id && !assignment.cancelledAt,
  );
  const rows = assignments.flatMap((assignment) =>
    assignmentRoster(model, assignment, assignedLesson(model, assignment) ?? lesson, nowIso),
  );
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
    const lesson = assignedLesson(model, assignment);
    const cohort = model.teachingCohorts.find(
      (item) => assignment.cohortIds.includes(item.id) && item.members.some((m) => m.id === learnerId),
    );
    if (!lesson || !cohort || assignment.cancelledAt) return [];
    const progress = progressOf(model, assignment.id, learnerId);
    const quiz = quizRecord(model, assignment, learnerId, nowIso);
    const state = progressState(assignment, lesson, progress, quiz.standing);
    // With the steps done and the exam closed there is nothing left to do, so the lesson leaves the to-do list.
    const isQuizMissed = quiz.standing === QUIZ.MISSED && isStepsComplete(assignment, lesson, progress);
    const status =
      state === STATE.COMPLETED
        ? ROUND.HANDED_IN
        : isQuizMissed
          ? ROUND.MISSED
          : now < Date.parse(assignment.opensAt)
            ? ROUND.UPCOMING
            : state === STATE.STARTED
              ? ROUND.IN_PROGRESS
              : ROUND.TO_DO;
    const completedAt = state === STATE.COMPLETED ? finishedAt(progress, quiz) : undefined;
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
        ...(completedAt
          ? { submittedAt: completedAt, isLate: isFinishedLate(completedAt, assignment.dueAt) }
          : {}),
        ...(isQuizMissed ? { isQuizMissed } : {}),
      },
    ];
  });
}
