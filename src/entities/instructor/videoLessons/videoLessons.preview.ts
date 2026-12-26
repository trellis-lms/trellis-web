import { INBOX_LIMITS } from "../inbox/inbox.constants";
import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_PERSONAS as P,
} from "../model/instructor.constants";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
import {
  VIDEO_ASSIGNMENT_ID_PREFIX,
  VIDEO_LESSON_ACTIONS as A,
  VIDEO_LESSON_ERRORS,
  VIDEO_LESSON_ID_PREFIX,
  VIDEO_LESSON_LIMITS as LIMITS,
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEP_ORDER,
} from "./videoLessons.constants";
import { removeWordSource, saveWordCard } from "@/entities/learning/review/review.preview";
import { buildExercise, gradeExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import { EXERCISE_CONTEXTS, EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import { recordExerciseAttempt } from "@/entities/learning/videoPractice/videoPractice.preview";
import { practiceSentenceOf } from "@/entities/learning/videoPractice/videoPractice.selectors";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { changeAssignment, isOfArchivedClassesOnly } from "./videoLessons.changes";
import {
  assignedLesson,
  contentOf,
  findVideoLesson,
  isAssignmentComplete,
  progressOf,
  quizCandidates,
} from "./videoLessons.selectors";
import type {
  VideoAssignment,
  VideoLessonCommand,
  VideoLesson,
  VideoLessonDraft,
  VideoProgress,
  VideoProgressCommand,
} from "./videoLessons.types";

const MS_PER_SECOND = 1000;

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

const tidy = (content: VideoLessonDraft): VideoLessonDraft => ({
  ...content,
  title: content.title.trim(),
  keyCueIndexes: [...new Set(content.keyCueIndexes)].sort((a, b) => a - b),
  vocabulary: content.vocabulary.map((word) => ({
    ...word,
    word: word.word.trim(),
    meaning: word.meaning.trim(),
  })),
});

/** The lesson's own fields around new content; optional content the new version dropped does not linger. */
function replaceContent(lesson: VideoLesson, content: VideoLessonDraft): VideoLesson {
  const { id, ownerId, isDraft, createdAt, updatedAt, revision } = lesson;
  return { ...content, id, ownerId, isDraft, createdAt, updatedAt, revision };
}

const withLesson = (model: InstructorModel, lesson: VideoLesson): InstructorResult => ({
  ok: true,
  model: {
    ...model,
    videoLessons: model.videoLessons.map((item) => (item.id === lesson.id ? lesson : item)),
  },
});

/** Classes already working on the lesson keep the version they were given; the next ones get the new one. */
function saveLesson(
  model: InstructorModel,
  lesson: VideoLesson,
  content: VideoLessonDraft,
  now: string,
): InstructorResult {
  if (!isValidDraft(content)) return { ok: false, error: E.REQUIRED };
  const next: VideoLesson = {
    ...replaceContent(lesson, tidy(content)),
    isDraft: false,
    updatedAt: now,
    revision: lesson.revision + 1,
  };
  const pinned = contentOf(lesson);
  return withLesson(
    {
      ...model,
      videoAssignments: model.videoAssignments.map((item) =>
        item.lessonId === lesson.id && !item.pinned ? { ...item, pinned } : item,
      ),
    },
    next,
  );
}

/** Only students the assignment reaches can be reminded of it. */
function remind(
  model: InstructorModel,
  lesson: VideoLesson,
  command: Extract<VideoLessonCommand, { kind: typeof A.REMIND }>,
  now: string,
): InstructorResult {
  const assignment = model.videoAssignments.find(
    (item) => item.id === command.assignmentId && item.lessonId === lesson.id,
  );
  if (!assignment) return { ok: false, error: E.NOT_FOUND };
  if (assignment.cancelledAt || isOfArchivedClassesOnly(model, assignment))
    return { ok: false, error: E.CONFLICT };
  const text = command.text.trim();
  const reachable = new Set(
    model.teachingCohorts
      .filter((cohort) => assignment.cohortIds.includes(cohort.id))
      .flatMap((cohort) => cohort.members.map((member) => member.id)),
  );
  if (
    !text ||
    text.length > INBOX_LIMITS.REMINDER ||
    !command.studentIds.length ||
    !command.studentIds.every((id) => reachable.has(id))
  )
    return { ok: false, error: E.REQUIRED };
  const reminder = { studentIds: [...new Set(command.studentIds)], text, at: now };
  return {
    ok: true,
    model: {
      ...model,
      videoAssignments: model.videoAssignments.map((item) =>
        item.id === assignment.id ? { ...item, reminders: [...(item.reminders ?? []), reminder] } : item,
      ),
    },
  };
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
    if (!command.isDraft && !isValidDraft(command.content)) return { ok: false, error: E.REQUIRED };
    const lesson: VideoLesson = {
      ...(command.isDraft ? command.content : tidy(command.content)),
      id: `${VIDEO_LESSON_ID_PREFIX}${model.videoSequence}`,
      ownerId: actor.userId,
      isDraft: command.isDraft,
      createdAt: now,
      updatedAt: now,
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
  if (command.kind === A.SAVE_DRAFT)
    return withLesson(
      model,
      lesson.isDraft
        ? { ...replaceContent(lesson, command.content), updatedAt: now }
        : { ...lesson, pending: { content: command.content, at: now } },
    );
  if (command.kind === A.DISCARD) {
    if (lesson.isDraft)
      return {
        ok: true,
        model: { ...model, videoLessons: model.videoLessons.filter((item) => item.id !== lesson.id) },
      };
    const { pending: _pending, ...saved } = lesson;
    return withLesson(model, saved);
  }
  if (command.kind === A.SAVE) return saveLesson(model, lesson, command.content, now);
  if (command.kind === A.REMIND) return remind(model, lesson, command, now);
  if (command.kind === A.CHANGE_DUE || command.kind === A.CANCEL)
    return changeAssignment(model, lesson, command, now);
  if (lesson.isDraft) return { ok: false, error: E.REQUIRED };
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
  const isOpenFor = (item: VideoAssignment) =>
    item.lessonId === lesson.id &&
    !item.cancelledAt &&
    Date.parse(item.dueAt) > Date.parse(now) &&
    item.cohortIds.some((id) => command.cohortIds.includes(id));
  if (model.videoAssignments.some(isOpenFor)) return { ok: false, error: VIDEO_LESSON_ERRORS.ALREADY_GIVEN };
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

function lessonSentence(lesson: VideoLesson, index: number, segment: VideoLesson["cues"][number]) {
  return practiceSentenceOf({
    videoId: lesson.videoId,
    videoTitle: lesson.title,
    transcriptId: null,
    isSpokenInVideo: true,
    language: lesson.language,
    segment,
    index,
    translation: lesson.translations[index] ?? "",
  });
}

/** A student's work on an assignment of one of their classes. Opens at `opensAt`; late work still counts. */
export function applyVideoProgress(
  model: InstructorModel,
  command: VideoProgressCommand,
  learnerId: string,
  now: string,
): InstructorResult {
  const assignment = model.videoAssignments.find((item) => item.id === command.assignmentId);
  const lesson = assignment ? assignedLesson(model, assignment) : undefined;
  if (!assignment || !lesson) return { ok: false, error: E.NOT_FOUND };
  const member = model.teachingCohorts.some(
    (cohort) => assignment.cohortIds.includes(cohort.id) && cohort.members.some((m) => m.id === learnerId),
  );
  // Another student's assignment reads as missing, the same answer the backend gives.
  if (!member) return { ok: false, error: E.NOT_FOUND };
  if (assignment.cancelledAt) return { ok: false, error: E.CONFLICT };
  if (Date.parse(now) < Date.parse(assignment.opensAt)) return { ok: false, error: E.FORBIDDEN };
  const isKeyCue = (index: number) => lesson.keyCueIndexes.includes(index);
  const current: VideoProgress = progressOf(model, assignment.id, learnerId) ?? {
    assignmentId: assignment.id,
    learnerId,
    watchedCueIndexes: [],
    spoken: {},
    written: {},
    savedWordIds: [],
    updatedAt: now,
  };
  let next: VideoProgress;
  let reviewed = model;
  if (command.kind === PA.TOGGLE_WORD) {
    const word = lesson.vocabulary.find((item) => item.id === command.wordId);
    if (!word) return { ok: false, error: E.NOT_FOUND };
    // A saved word is a review card from this moment on; saving it again from another sentence joins the same card.
    const cueIndex = lesson.cues.findIndex((cue) => cue.text === word.sentence);
    const cue = lesson.cues[cueIndex];
    const source = {
      text: word.sentence,
      lessonId: lesson.id,
      cueIndex: cue ? cueIndex : null,
      startSeconds: cue ? cue.startMs / MS_PER_SECOND : null,
    };
    reviewed = current.savedWordIds.includes(word.id)
      ? removeWordSource(model, learnerId, word.word, lesson.language, source)
      : saveWordCard(
          model,
          learnerId,
          { surface: word.word, meaning: word.meaning, language: lesson.language, deckId: lesson.id, source },
          now,
        );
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
    else {
      const key = String(command.cueIndex);
      const cue = lesson.cues[command.cueIndex];
      if (!cue) return { ok: false, error: E.NOT_FOUND };
      const sentence = lessonSentence(lesson, command.cueIndex, cue);
      let result: ExerciseResult;
      let tries: number;
      if (command.kind === PA.SHADOW) {
        result = gradeExercise(buildExercise(EXERCISE_KINDS.SHADOWING, sentence), {
          typed: [],
          selfRating: command.rating,
        });
        tries = (current.spoken[key]?.tries ?? 0) + 1;
        next = { ...current, spoken: { ...current.spoken, [key]: { rating: command.rating, tries } } };
      } else {
        result = gradeExercise(buildExercise(EXERCISE_KINDS.DICTATION, sentence), {
          typed: [command.typed],
          selfRating: null,
        });
        tries = (current.written[key]?.tries ?? 0) + 1;
        const best = Math.max(current.written[key]?.best ?? 0, result.score ?? 0);
        next = { ...current, written: { ...current.written, [key]: { best, tries } } };
      }
      // The same log the student's own videos write to, so a missed sentence comes back in Review by one rule.
      const logged = recordExerciseAttempt(
        model,
        learnerId,
        {
          id: `${assignment.id}-${learnerId}-${result.kind}-${key}-${tries}`,
          sentence,
          context: EXERCISE_CONTEXTS.LESSON,
          result,
        },
        now,
      );
      if (!logged.ok) return logged;
      reviewed = logged.model;
    }
  }
  next = { ...next, updatedAt: now };
  // Finishing is recorded once; redoing a sentence later never moves the date.
  if (!next.completedAt && isAssignmentComplete(assignment, lesson, next))
    next = { ...next, completedAt: now };
  const others = model.videoProgress.filter(
    (item) => item.assignmentId !== assignment.id || item.learnerId !== learnerId,
  );
  return { ok: true, model: { ...reviewed, videoProgress: [...others, next] } };
}
