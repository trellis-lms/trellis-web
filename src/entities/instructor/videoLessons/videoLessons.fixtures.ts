/*
 * The sample teacher's video lessons: one given to the Saturday reading club, where students stand at
 * every stage (finished, halfway, not started), and one not given to any class yet. Built through
 * the same commands the screens use. Replaced by the video lesson contract when it lands.
 */
import { findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { addReviewFixtures } from "@/entities/learning/review/review.fixtures";
import { addVideoPracticeFixtures } from "@/entities/learning/videoPractice/videoPractice.fixtures";
import { CLASS_CLOCKS } from "../groups/teachingGroups.constants";
import { INSTRUCTOR_OUTCOMES, INSTRUCTOR_PERSONAS } from "../model/instructor.constants";
import type { InstructorModel, InstructorResult, SampleOwner } from "../model/instructor.types";
import {
  VIDEO_LESSON_ACTIONS as A,
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEP_ORDER,
} from "./videoLessons.constants";
import { draftFromTranscript, suggestVocabulary } from "./videoLessons.drafts";
import { applyVideoLessonCommand, applyVideoProgress } from "./videoLessons.preview";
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
const STUDENTS = { MINH_ANH: "1002", HANA: "1021", MAI: "1025", KHOA: "1026" } as const;
/** Minh Anh keeps three words from the lesson she is working on; the review fixtures add the rest of her deck. */
const MINH_ANH_WORDS = 3;

function unwrap(result: InstructorResult): InstructorModel {
  if (!result.ok) throw new Error(`Sample video step failed: ${result.error}`);
  return result.model;
}

function lessonFor(
  model: InstructorModel,
  videoId: string,
  keyCueIndexes: number[],
  owner: SampleOwner,
  title?: string,
) {
  const view = findVideoFixture(videoId);
  if (!view) throw new Error("Missing sample video");
  const base = draftFromTranscript(view);
  const draft = { ...base, title: title ?? base.title, keyCueIndexes };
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
    [STUDENTS.KHOA, { assignmentId, kind: PA.WATCH, cueIndex: TEARS_KEY_CUES[0] ?? 0 }],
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
  return addReviewStory(addIeltsLessons(worked, owner));
}

/** The rest of Minh Anh's review deck, spread over the first three lessons and her own saved words. */
function addReviewStory(model: InstructorModel): InstructorModel {
  const words = addReviewFixtures(model, STUDENTS.MINH_ANH, CLASS_CLOCKS.INITIAL);
  return addVideoPracticeFixtures(words, STUDENTS.MINH_ANH, CLASS_CLOCKS.INITIAL);
}

const IELTS = {
  CLASS: "personal-class-ielts",
  /** The open writing round of the IELTS class: the second lesson ends with it. */
  QUIZ_ROUND: "session-16",
  FIRST_OPENS_AT: "2026-11-24T01:00:00Z",
  FIRST_DUE_AT: "2026-12-01T16:00:00Z",
  FIRST_WORKED_AT: "2026-11-26T12:00:00Z",
  SECOND_OPENS_AT: "2026-12-02T01:00:00Z",
  SECOND_DUE_AT: "2026-12-10T16:00:00Z",
  SECOND_WORKED_AT: "2026-12-02T14:00:00Z",
} as const;
const IELTS_STUDENTS = { NAM: "1041", TAM: "1042", CHAU: "1043", TUAN: "1044", SAM: "1005" } as const;
const SPEAKING_TITLE = "Tears of Steel · hội thoại ngắn";
const SPEAKING_KEY_CUES = [3, 6, 10, 15];
const SINTEL_REVISION_KEY_CUES = [1, 3, 5, 9];
const SINTEL_REVISION_TITLE = "Sintel · luyện nghe từ vựng phiêu lưu";

/** Every step on the given sentences: what a student who finished the lesson has done. */
function fullWork(assignmentId: string, learnerId: string, cues: number[], accuracy: number) {
  return cues.flatMap((cueIndex): [string, VideoProgressCommand][] => [
    [learnerId, { assignmentId, kind: PA.WATCH, cueIndex }],
    [learnerId, { assignmentId, kind: PA.SHADOW, cueIndex }],
    [learnerId, { assignmentId, kind: PA.DICTATE, cueIndex, accuracy }],
  ]);
}

/**
 * Two more lessons given to the IELTS class, so the lesson pages show every stage: one overdue with
 * students finished, half way and not started, and one with a quiz (the open writing round), plus a
 * lesson not given to anybody. Built after the first story so its ids do not move.
 */
function addIeltsLessons(model: InstructorModel, owner: SampleOwner): InstructorModel {
  if (!model.teachingCohorts.some((cohort) => cohort.id === IELTS.CLASS)) return model;
  const actor = {
    persona: INSTRUCTOR_PERSONAS.PERSONAL,
    outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
    userId: owner.id,
    displayName: owner.name,
    now: STORY.CREATED_AT,
  };
  const sintel = model.videoLessons.find((lesson) => lesson.videoId === STORY.SINTEL);
  if (!sintel) return model;
  let next = lessonFor(model, STORY.TEARS, SPEAKING_KEY_CUES, owner, SPEAKING_TITLE);
  const speaking = next.videoLessons.find((lesson) => lesson.title === SPEAKING_TITLE);
  next = lessonFor(next, STORY.SINTEL, SINTEL_REVISION_KEY_CUES, owner, SINTEL_REVISION_TITLE);
  if (!speaking) return next;

  next = unwrap(
    applyVideoLessonCommand(
      next,
      {
        kind: A.ASSIGN,
        lessonId: sintel.id,
        cohortIds: [IELTS.CLASS],
        opensAt: IELTS.FIRST_OPENS_AT,
        dueAt: IELTS.FIRST_DUE_AT,
        steps: [...VIDEO_STEP_ORDER],
      },
      actor,
    ),
  );
  const overdue = next.videoAssignments[0]?.id ?? "";
  next = unwrap(
    applyVideoLessonCommand(
      next,
      {
        kind: A.ASSIGN,
        lessonId: speaking.id,
        cohortIds: [IELTS.CLASS],
        opensAt: IELTS.SECOND_OPENS_AT,
        dueAt: IELTS.SECOND_DUE_AT,
        steps: [...VIDEO_STEP_ORDER],
        quizSessionId: IELTS.QUIZ_ROUND,
      },
      actor,
    ),
  );
  const withQuiz = next.videoAssignments[0]?.id ?? "";

  const first = (learnerId: string, cues: number[]) =>
    cues.flatMap((cueIndex): [string, VideoProgressCommand][] => [
      [learnerId, { assignmentId: overdue, kind: PA.WATCH, cueIndex }],
    ]);
  const firstWork: [string, VideoProgressCommand][] = [
    ...fullWork(overdue, IELTS_STUDENTS.NAM, SINTEL_KEY_CUES, 94),
    ...fullWork(overdue, IELTS_STUDENTS.SAM, SINTEL_KEY_CUES, 81),
    ...first(IELTS_STUDENTS.TAM, SINTEL_KEY_CUES),
    ...first(IELTS_STUDENTS.CHAU, SINTEL_KEY_CUES.slice(0, 1)),
  ];
  const secondWork: [string, VideoProgressCommand][] = [
    ...fullWork(withQuiz, IELTS_STUDENTS.NAM, SPEAKING_KEY_CUES, 90),
    ...fullWork(withQuiz, IELTS_STUDENTS.TAM, SPEAKING_KEY_CUES, 72),
    ...fullWork(withQuiz, IELTS_STUDENTS.SAM, SPEAKING_KEY_CUES.slice(0, 2), 85),
    [IELTS_STUDENTS.CHAU, { assignmentId: withQuiz, kind: PA.WATCH, cueIndex: SPEAKING_KEY_CUES[0] ?? 0 }],
  ];
  const progressed = [
    ...firstWork.map((entry) => [...entry, IELTS.FIRST_WORKED_AT] as const),
    ...secondWork.map((entry) => [...entry, IELTS.SECOND_WORKED_AT] as const),
  ].reduce(
    (current, [learnerId, command, at]) => unwrap(applyVideoProgress(current, command, learnerId, at)),
    next,
  );
  const word = speaking.vocabulary[0];
  return word
    ? unwrap(
        applyVideoProgress(
          progressed,
          { assignmentId: withQuiz, kind: PA.TOGGLE_WORD, wordId: word.id },
          IELTS_STUDENTS.NAM,
          IELTS.SECOND_WORKED_AT,
        ),
      )
    : progressed;
}
