import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_PERSONAS as P,
} from "../model/instructor.constants";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
import {
  VIDEO_ASSIGNMENT_ID_PREFIX,
  VIDEO_LESSON_ACTIONS as A,
  VIDEO_LESSON_ID_PREFIX,
  VIDEO_LESSON_LIMITS as LIMITS,
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEP_ORDER,
} from "./videoLessons.constants";
import { APP_TIME_ZONE } from "@/shared/constants/time";
import { recallDueAt } from "@/entities/learning/library/flashcard.preview";
import {
  findVideoLesson,
  isAssignmentComplete,
  progressOf,
  quizCandidates,
  reviewCards,
} from "./videoLessons.selectors";
import type {
  VideoLessonCommand,
  VideoLessonDraft,
  VideoProgress,
  VideoProgressCommand,
  WordReview,
  WordReviewCommand,
  WordReviewLog,
} from "./videoLessons.types";

const MAX_ACCURACY = 100;

function isValidDraft(draft: VideoLessonDraft): boolean {
  const title = draft.title.trim();
  return (
    Boolean(draft.videoId) &&
    title.length > 0 &&
    title.length <= LIMITS.TITLE &&
    draft.cues.length > 0 &&
    draft.keyCueIndexes.length > 0 &&
    draft.keyCueIndexes.length <= LIMITS.KEY_SENTENCES &&
    draft.keyCueIndexes.every(
      (index) => Number.isInteger(index) && index >= 0 && index < draft.cues.length,
    ) &&
    draft.vocabulary.length <= LIMITS.WORDS &&
    draft.vocabulary.every(
      (word) =>
        word.word.trim().length > 0 &&
        word.word.length <= LIMITS.WORD &&
        word.meaning.trim().length > 0 &&
        word.meaning.length <= LIMITS.MEANING,
    )
  );
}

/** The teacher's writes: create a lesson from a transcript, then give it to classes. Owner only. */
export function applyVideoLessonCommand(
  model: InstructorModel,
  command: VideoLessonCommand,
  actor: InstructorActor,
): InstructorResult {
  if (actor.persona !== P.PERSONAL || !actor.userId) return { ok: false, error: E.FORBIDDEN };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  const now = actor.now ?? "";
  if (command.kind === A.CREATE) {
    const { kind: _kind, ...draft } = command;
    if (!isValidDraft(draft)) return { ok: false, error: E.REQUIRED };
    const lesson = {
      ...draft,
      id: `${VIDEO_LESSON_ID_PREFIX}${model.videoSequence}`,
      ownerId: actor.userId,
      title: draft.title.trim(),
      keyCueIndexes: [...new Set(draft.keyCueIndexes)].sort((a, b) => a - b),
      vocabulary: draft.vocabulary.map((word) => ({
        ...word,
        word: word.word.trim(),
        meaning: word.meaning.trim(),
      })),
      createdAt: now,
      revision: 1,
    };
    return {
      ok: true,
      model: {
        ...model,
        videoSequence: model.videoSequence + 1,
        videoLessons: [lesson, ...model.videoLessons],
      },
    };
  }
  const lesson = findVideoLesson(model, command.lessonId);
  if (!lesson) return { ok: false, error: E.NOT_FOUND };
  if (lesson.ownerId !== actor.userId) return { ok: false, error: E.FORBIDDEN };
  const owned = new Set(
    model.teachingCohorts
      .filter((cohort) => cohort.instructorId === actor.userId && !cohort.personal.archived)
      .map((cohort) => cohort.id),
  );
  const opens = Date.parse(command.opensAt),
    due = Date.parse(command.dueAt);
  if (
    !command.cohortIds.length ||
    !command.cohortIds.every((id) => owned.has(id)) ||
    !command.steps.length ||
    !Number.isFinite(opens) ||
    !Number.isFinite(due)
  )
    return { ok: false, error: E.REQUIRED };
  if (due <= opens) return { ok: false, error: E.DURATION };
  // The quiz must reach every assigned class, or some students could never finish the lesson.
  if (
    command.quizSessionId &&
    !quizCandidates(model, command.cohortIds).some((session) => session.id === command.quizSessionId)
  )
    return { ok: false, error: E.NOT_FOUND };
  const assignment = {
    id: `${VIDEO_ASSIGNMENT_ID_PREFIX}${model.videoSequence}`,
    lessonId: lesson.id,
    cohortIds: [...new Set(command.cohortIds)],
    opensAt: command.opensAt,
    dueAt: command.dueAt,
    timeZone: command.timeZone ?? APP_TIME_ZONE,
    steps: VIDEO_STEP_ORDER.filter((step) => command.steps.includes(step)),
    ...(command.quizSessionId ? { quizSessionId: command.quizSessionId } : {}),
    createdAt: now,
  };
  return {
    ok: true,
    model: {
      ...model,
      videoSequence: model.videoSequence + 1,
      videoAssignments: [assignment, ...model.videoAssignments],
    },
  };
}

const addIndex = (list: number[], index: number) =>
  list.includes(index) ? list : [...list, index].sort((a, b) => a - b);

/** A student's work on an assignment of one of their classes. Opens at `opensAt`; late work still counts. */
export function applyVideoProgress(
  model: InstructorModel,
  command: VideoProgressCommand,
  learnerId: string,
  now: string,
): InstructorResult {
  const assignment = model.videoAssignments.find((item) => item.id === command.assignmentId);
  const lesson = assignment ? findVideoLesson(model, assignment.lessonId) : undefined;
  if (!assignment || !lesson) return { ok: false, error: E.NOT_FOUND };
  const member = model.teachingCohorts.some(
    (cohort) => assignment.cohortIds.includes(cohort.id) && cohort.members.some((m) => m.id === learnerId),
  );
  // Another student's assignment reads as missing, the same answer the backend gives.
  if (!member) return { ok: false, error: E.NOT_FOUND };
  if (Date.parse(now) < Date.parse(assignment.opensAt)) return { ok: false, error: E.FORBIDDEN };
  const isKeyCue = (index: number) => lesson.keyCueIndexes.includes(index);
  const current: VideoProgress = progressOf(model, assignment.id, learnerId) ?? {
    assignmentId: assignment.id,
    learnerId,
    watchedCueIndexes: [],
    shadowedCueIndexes: [],
    dictation: {},
    savedWordIds: [],
    updatedAt: now,
  };
  let next: VideoProgress;
  if (command.kind === PA.TOGGLE_WORD) {
    if (!lesson.vocabulary.some((word) => word.id === command.wordId))
      return { ok: false, error: E.NOT_FOUND };
    next = {
      ...current,
      savedWordIds: current.savedWordIds.includes(command.wordId)
        ? current.savedWordIds.filter((id) => id !== command.wordId)
        : [...current.savedWordIds, command.wordId],
    };
  } else {
    if (!isKeyCue(command.cueIndex)) return { ok: false, error: E.NOT_FOUND };
    if (command.kind === PA.WATCH)
      next = { ...current, watchedCueIndexes: addIndex(current.watchedCueIndexes, command.cueIndex) };
    else if (command.kind === PA.SHADOW)
      next = { ...current, shadowedCueIndexes: addIndex(current.shadowedCueIndexes, command.cueIndex) };
    else {
      const accuracy = Math.max(0, Math.min(MAX_ACCURACY, Math.round(command.accuracy)));
      const key = String(command.cueIndex);
      next = {
        ...current,
        dictation: { ...current.dictation, [key]: Math.max(current.dictation[key] ?? 0, accuracy) },
      };
    }
  }
  next = { ...next, updatedAt: now };
  // Finishing is recorded once; redoing a sentence later never moves the date.
  if (!next.completedAt && isAssignmentComplete(assignment, lesson, next))
    next = { ...next, completedAt: now };
  const others = model.videoProgress.filter(
    (item) => item.assignmentId !== assignment.id || item.learnerId !== learnerId,
  );
  return { ok: true, model: { ...model, videoProgress: [...others, next] } };
}

/**
 * Rates one saved word and schedules it again. A retried request with the same client id is answered
 * from the log instead of being counted twice; a stale revision or a word not yet due is a conflict.
 */
export function applyWordReview(
  model: InstructorModel,
  command: WordReviewCommand,
  learnerId: string,
  now: string,
): InstructorResult {
  if (!command.clientReviewId.trim()) return { ok: false, error: E.REQUIRED };
  const prior = model.wordReviewLog.find(
    (item) => item.id === command.clientReviewId && item.learnerId === learnerId,
  );
  if (prior)
    return prior.lessonId === command.lessonId &&
      prior.wordId === command.wordId &&
      prior.rating === command.rating
      ? { ok: true, model }
      : { ok: false, error: E.CONFLICT };
  const card = reviewCards(model, learnerId).find(
    (item) => item.lesson.id === command.lessonId && item.word.id === command.wordId,
  );
  // A word the student never saved, or one in a lesson they cannot see, reads as missing.
  if (!card) return { ok: false, error: E.NOT_FOUND };
  if (card.revision !== command.expectedRevision || card.dueAt > now) return { ok: false, error: E.CONFLICT };
  const dueAt = recallDueAt(command.rating, now);
  const review: WordReview = {
    learnerId,
    lessonId: card.lesson.id,
    wordId: card.word.id,
    dueAt,
    revision: card.revision + 1,
    lastRating: command.rating,
    reviewedAt: now,
  };
  const log: WordReviewLog = {
    id: command.clientReviewId,
    learnerId,
    lessonId: card.lesson.id,
    wordId: card.word.id,
    word: card.word.word,
    rating: command.rating,
    reviewedAt: now,
    dueAt,
    previousRevision: card.revision,
  };
  const others = model.wordReviews.filter(
    (item) =>
      !(item.learnerId === learnerId && item.lessonId === card.lesson.id && item.wordId === card.word.id),
  );
  return {
    ok: true,
    model: { ...model, wordReviews: [...others, review], wordReviewLog: [log, ...model.wordReviewLog] },
  };
}
