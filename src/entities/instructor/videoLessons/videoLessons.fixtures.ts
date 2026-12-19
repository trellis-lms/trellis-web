/*
 * The sample teacher's video lessons: one given to the Saturday reading club, where students stand at
 * every stage (finished, halfway, not started), and one not given to any class yet. Built through
 * the same commands the screens use. Replaced by the video lesson contract when it lands.
 */
import { findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { RECALL_RATINGS } from "@/entities/learning/library/flashcard.constants";
import { INSTRUCTOR_OUTCOMES, INSTRUCTOR_PERSONAS } from "../model/instructor.constants";
import type { InstructorModel, InstructorResult, SampleOwner } from "../model/instructor.types";
import {
  VIDEO_LESSON_ACTIONS as A,
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEP_ORDER,
} from "./videoLessons.constants";
import { draftFromTranscript, suggestVocabulary } from "./videoLessons.drafts";
import { applyVideoLessonCommand, applyVideoProgress, applyWordReview } from "./videoLessons.preview";
import type { VideoLessonWord, VideoProgressCommand } from "./videoLessons.types";

const STORY = {
  TEARS: "R6MlUcmOul8",
  SINTEL: "eRsGyueVLvQ",
  CLASS_READING: "personal-class-reading",
  CREATED_AT: "2026-12-01T09:00:00Z",
  OPENS_AT: "2026-12-02T01:00:00Z",
  DUE_AT: "2026-12-09T16:00:00Z",
  WORKED_AT: "2026-12-02T13:30:00Z",
} as const;
const TEARS_KEY_CUES = [1, 8, 13, 14, 22];
const SINTEL_KEY_CUES = [0, 2, 8, 11];
const SAMPLE_LOCALE = "vi";
/** Words the glossary has no entry for, written by the teacher. */
const TEARS_EXTRA_WORDS: Omit<VideoLessonWord, "id">[] = [
  {
    word: "rockstar",
    meaning: "ngôi sao nhạc rock; người rất giỏi",
    sentence: "Of course you're ready, you're a rockstar.",
  },
  { word: "worry", meaning: "lo lắng", sentence: "Nothing to worry about." },
];
const STUDENTS = { MINH_ANH: "1002", HANA: "1021", MAI: "1025", OMAR: "1026" } as const;
/** Minh Anh keeps three words and has already rated the first one, so the review page has both states. */
const MINH_ANH_WORDS = 3;

function unwrap(result: InstructorResult): InstructorModel {
  if (!result.ok) throw new Error(`Sample video step failed: ${result.error}`);
  return result.model;
}

function lessonFor(model: InstructorModel, videoId: string, keyCueIndexes: number[], owner: SampleOwner) {
  const view = findVideoFixture(videoId);
  if (!view) throw new Error("Missing sample video");
  const draft = { ...draftFromTranscript(view), keyCueIndexes };
  const suggested = suggestVocabulary(draft, view.glossary, SAMPLE_LOCALE);
  const extra = videoId === STORY.TEARS ? TEARS_EXTRA_WORDS : [];
  const vocabulary = [
    ...suggested,
    ...extra.map((word, index) => ({ ...word, id: `word-${suggested.length + index + 1}` })),
  ];
  return unwrap(
    applyVideoLessonCommand(
      model,
      { kind: A.CREATE, ...draft, vocabulary },
      {
        persona: INSTRUCTOR_PERSONAS.PERSONAL,
        outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
        userId: owner.id,
        displayName: owner.name,
        now: STORY.CREATED_AT,
      },
    ),
  );
}

export function addVideoLessonStory(model: InstructorModel, owner: SampleOwner): InstructorModel {
  if (!model.teachingCohorts.some((cohort) => cohort.id === STORY.CLASS_READING)) return model;
  let next = lessonFor(model, STORY.SINTEL, SINTEL_KEY_CUES, owner);
  next = lessonFor(next, STORY.TEARS, TEARS_KEY_CUES, owner);
  const tears = next.videoLessons.find((lesson) => lesson.videoId === STORY.TEARS);
  if (!tears) return next;
  next = unwrap(
    applyVideoLessonCommand(
      next,
      {
        kind: A.ASSIGN,
        lessonId: tears.id,
        cohortIds: [STORY.CLASS_READING],
        opensAt: STORY.OPENS_AT,
        dueAt: STORY.DUE_AT,
        steps: [...VIDEO_STEP_ORDER],
      },
      {
        persona: INSTRUCTOR_PERSONAS.PERSONAL,
        outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
        userId: owner.id,
        displayName: owner.name,
        now: STORY.CREATED_AT,
      },
    ),
  );
  const assignmentId = next.videoAssignments[0]?.id ?? "";
  const work: [string, VideoProgressCommand][] = [
    ...TEARS_KEY_CUES.flatMap((cueIndex, order): [string, VideoProgressCommand][] => [
      [STUDENTS.HANA, { assignmentId, kind: PA.WATCH, cueIndex }],
      [STUDENTS.HANA, { assignmentId, kind: PA.SHADOW, cueIndex }],
      [STUDENTS.HANA, { assignmentId, kind: PA.DICTATE, cueIndex, accuracy: 100 - order * 6 }],
      [STUDENTS.MAI, { assignmentId, kind: PA.WATCH, cueIndex }],
    ]),
    [STUDENTS.MAI, { assignmentId, kind: PA.SHADOW, cueIndex: TEARS_KEY_CUES[0] ?? 0 }],
    [STUDENTS.MAI, { assignmentId, kind: PA.DICTATE, cueIndex: TEARS_KEY_CUES[0] ?? 0, accuracy: 75 }],
    [STUDENTS.OMAR, { assignmentId, kind: PA.WATCH, cueIndex: TEARS_KEY_CUES[0] ?? 0 }],
    [STUDENTS.HANA, { assignmentId, kind: PA.TOGGLE_WORD, wordId: tears.vocabulary[0]?.id ?? "" }],
    [STUDENTS.MINH_ANH, { assignmentId, kind: PA.WATCH, cueIndex: TEARS_KEY_CUES[0] ?? 0 }],
    [STUDENTS.MINH_ANH, { assignmentId, kind: PA.WATCH, cueIndex: TEARS_KEY_CUES[1] ?? 0 }],
    ...tears.vocabulary
      .slice(0, MINH_ANH_WORDS)
      .map((word): [string, VideoProgressCommand] => [
        STUDENTS.MINH_ANH,
        { assignmentId, kind: PA.TOGGLE_WORD, wordId: word.id },
      ]),
  ];
  const worked = work.reduce(
    (current, [learnerId, command]) =>
      unwrap(applyVideoProgress(current, command, learnerId, STORY.WORKED_AT)),
    next,
  );
  const first = tears.vocabulary[0];
  if (!first) return worked;
  return unwrap(
    applyWordReview(
      worked,
      {
        lessonId: tears.id,
        wordId: first.id,
        clientReviewId: "sample-word-review-1",
        rating: RECALL_RATINGS.GOOD,
        expectedRevision: 0,
      },
      STUDENTS.MINH_ANH,
      STORY.WORKED_AT,
    ),
  );
}
