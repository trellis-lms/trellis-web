/*
 * The sample teacher's video lessons: one given to the Saturday reading club, where students stand at
 * every stage (finished, halfway, not started), and one not given to any class yet. Built through
 * the same commands the screens use. Replaced by the video lesson contract when it lands.
 */
import { gradedResult } from "@/entities/learning/videoPractice/exerciseRegistry";
import { EXERCISE_KINDS, EXERCISE_OUTCOME } from "@/entities/learning/videoPractice/videoPractice.constants";
import { sampleGrading } from "@/entities/learning/videoPractice/videoPractice.sample";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { addReviewFixtures } from "@/entities/learning/review/review.fixtures";
import { addVideoPracticeFixtures } from "@/entities/learning/videoPractice/videoPractice.fixtures";
import {
  CONTENT_LANGUAGES,
  SELF_RATINGS,
  type SelfRating,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { CLOSED_QUIZ_NAMES } from "../sessions/classroomStory.fixtures";
import { CLASS_CLOCKS } from "../groups/teachingGroups.constants";
import { INSTRUCTOR_OUTCOMES, INSTRUCTOR_PERSONAS } from "../model/instructor.constants";
import type { InstructorModel, InstructorResult, SampleOwner } from "../model/instructor.types";
import {
  VIDEO_LESSON_ACTIONS as A,
  VIDEO_PROGRESS_ACTIONS as PA,
  VIDEO_STEP_ORDER,
} from "./videoLessons.constants";
import { draftFromTranscript, glossaryLookup, suggestVocabulary } from "./videoLessons.drafts";
import { lessonFromUpload, lessonFromView } from "./videoLessons.lookup";
import { applyVideoLessonCommand, applyVideoProgress } from "./videoLessons.preview";
import type { VideoLesson, VideoLessonWord, VideoProgressCommand } from "./videoLessons.types";

const STORY = {
  SPRITE: "_cMxraX_5RE",
  SINTEL: "eRsGyueVLvQ",
  CLASS_READING: "personal-class-reading",
  CREATED_AT: "2026-12-01T09:00:00Z",
  OPENS_AT: "2026-12-02T01:00:00Z",
  DUE_AT: "2026-12-09T16:00:00Z",
  WORKED_AT: "2026-12-02T13:30:00Z",
} as const;
const SPRITE_KEY_CUES = [6, 10, 14, 19, 25];
const SINTEL_KEY_CUES = [0, 2, 8, 11];
const SAMPLE_LOCALE = "vi";
/** Words the glossary has no entry for, written by the teacher. */
const SPRITE_EXTRA_WORDS: Omit<VideoLessonWord, "id">[] = [
  {
    word: "wagtail",
    meaning: "chim chìa vôi",
    sentence: "Shush! That’s a yellow wagtail. And she’s in distress!",
  },
  {
    word: "catch",
    meaning: "bắt được",
    sentence: "And I bet we’ll make a fortune if we catch one of those things.",
  },
];
const STUDENTS = { MINH_ANH: "1002", HANA: "1021", MAI: "1025", KHOA: "1026" } as const;
/** Minh Anh keeps three words from the lesson she is working on; the review fixtures add the rest of her deck. */
const MINH_ANH_WORDS = 3;

function unwrap(result: InstructorResult): InstructorModel {
  if (!result.ok) throw new Error(`Sample video step failed: ${result.error}`);
  return result.model;
}

const { HARD, OK, GOOD } = SELF_RATINGS;
/** How far a student is: the first `watched` sentences, a rating per sentence said, words left out per sentence written. */
type Work = { watched: number; said?: readonly SelfRating[]; missed?: readonly number[] };

/** Written through the student's own commands, in the order of the video, so every figure follows from the rules. */
function workOf(
  lesson: VideoLesson,
  assignmentId: string,
  learnerId: string,
  { watched, said = [], missed = [] }: Work,
): [string, VideoProgressCommand][] {
  const keys = lesson.keyCueIndexes;
  return [
    ...keys.slice(0, watched).map((cueIndex) => ({ assignmentId, kind: PA.WATCH, cueIndex })),
    ...keys.slice(0, said.length).map((cueIndex, order) => ({
      assignmentId,
      kind: PA.SHADOW,
      cueIndex,
      rating: said[order] ?? GOOD,
    })),
    ...keys.slice(0, missed.length).map((cueIndex, order) => ({
      assignmentId,
      kind: PA.DICTATE,
      cueIndex,
      result: writtenWithout(lesson.cues[cueIndex]?.text ?? "", missed[order] ?? 0),
    })),
  ].map((command) => [learnerId, command]);
}

/** A dictation with the last words left out, marked as the share of words written. */
function writtenWithout(text: string, count: number): ExerciseResult {
  const words = text.split(" ");
  const kept = words.slice(0, words.length - count);
  const score = Math.round((kept.length / words.length) * 100);
  const marking = sampleGrading({ kind: "dictation", typed: kept.join(" ") });
  return gradedResult(EXERCISE_KINDS.DICTATION, [kept.join(" ")], {
    ...marking,
    score,
    correctCount: count === 0 ? 1 : 0,
    outcome: count === 0 ? "FINE" : score >= EXERCISE_OUTCOME.DICTATION_SHAKY_FROM ? "SHAKY" : "MISSED",
  });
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
  const suggested = suggestVocabulary(draft, glossaryLookup(view.glossary, SAMPLE_LOCALE));
  const extra = videoId === STORY.SPRITE ? SPRITE_EXTRA_WORDS : [];
  const vocabulary = [
    ...suggested,
    ...extra.map((word, index) => ({ ...word, id: `word-${suggested.length + index + 1}` })),
  ];
  return unwrap(
    applyVideoLessonCommand(
      model,
      { kind: A.CREATE, isDraft: false, content: { ...draft, vocabulary } },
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

/** After Minh Anh's last practice and before "now", so the bell has one reminder to show. */
const REMINDED_AT = "2026-12-03T00:30:00Z";
const REMINDER_TEXT = "Bạn còn phần nghe chép chưa làm. Nhớ hoàn thành trước hạn nhé.";

export function addVideoLessonStory(model: InstructorModel, owner: SampleOwner): InstructorModel {
  if (!model.teachingCohorts.some((cohort) => cohort.id === STORY.CLASS_READING)) return model;
  let next = lessonFor(model, STORY.SINTEL, SINTEL_KEY_CUES, owner);
  next = lessonFor(next, STORY.SPRITE, SPRITE_KEY_CUES, owner);
  const sprite = next.videoLessons.find((lesson) => lesson.videoId === STORY.SPRITE);
  if (!sprite) return next;
  next = unwrap(
    applyVideoLessonCommand(
      next,
      {
        kind: A.ASSIGN,
        lessonId: sprite.id,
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
    ...workOf(sprite, assignmentId, STUDENTS.HANA, {
      watched: 5,
      said: [GOOD, GOOD, GOOD, OK, HARD],
      missed: [0, 0, 1, 2, 2],
    }),
    ...workOf(sprite, assignmentId, STUDENTS.MAI, {
      watched: 5,
      said: [GOOD, GOOD, OK, HARD, OK],
      missed: [1, 0, 0, 2],
    }),
    ...workOf(sprite, assignmentId, STUDENTS.KHOA, { watched: 5, said: [OK, GOOD, OK, HARD, HARD] }),
    ...workOf(sprite, assignmentId, STUDENTS.MINH_ANH, { watched: 5, said: [GOOD, OK] }),
    [STUDENTS.HANA, { assignmentId, kind: PA.TOGGLE_WORD, wordId: sprite.vocabulary[0]?.id ?? "" }],
    [STUDENTS.MAI, { assignmentId, kind: PA.TOGGLE_WORD, wordId: sprite.vocabulary[1]?.id ?? "" }],
    ...sprite.vocabulary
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
  const reminded = unwrap(
    applyVideoLessonCommand(
      worked,
      {
        kind: A.REMIND,
        lessonId: sprite.id,
        assignmentId,
        studentIds: [STUDENTS.MINH_ANH],
        text: REMINDER_TEXT,
      },
      {
        persona: INSTRUCTOR_PERSONAS.PERSONAL,
        outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
        userId: owner.id,
        displayName: owner.name,
        now: REMINDED_AT,
      },
    ),
  );
  return addReviewStory(
    addAuthoringLessons(addFinishedLesson(addIeltsLessons(reminded, owner), owner), owner),
    owner,
  );
}

const FINISHED = {
  OPENS_AT: "2026-11-24T01:00:00Z",
  DUE_AT: "2026-11-30T16:00:00Z",
  WORKED_AT: "2026-11-27T12:40:00Z",
} as const;

/**
 * Last week's lesson of the reading club, over by now. Two students finished it with its exam, Minh Anh
 * did every step but missed the exam, one stopped half way and one never opened it.
 */
function addFinishedLesson(model: InstructorModel, owner: SampleOwner): InstructorModel {
  // Newest first: the last match is the original lesson, not its revision, which stays unassigned.
  const sintel = model.videoLessons.findLast((lesson) => lesson.videoId === STORY.SINTEL);
  if (!sintel) return model;
  const assigned = unwrap(
    applyVideoLessonCommand(
      model,
      {
        kind: A.ASSIGN,
        lessonId: sintel.id,
        cohortIds: [STORY.CLASS_READING],
        opensAt: FINISHED.OPENS_AT,
        dueAt: FINISHED.DUE_AT,
        steps: [...VIDEO_STEP_ORDER],
      },
      {
        persona: INSTRUCTOR_PERSONAS.PERSONAL,
        outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
        userId: owner.id,
        displayName: owner.name,
        now: FINISHED.OPENS_AT,
      },
    ),
  );
  const assignmentId = assigned.videoAssignments[0]?.id ?? "";
  const next = withClosedQuiz(assigned, assignmentId, CLOSED_QUIZ_NAMES.READING);
  const work = [
    ...workOf(sintel, assignmentId, STUDENTS.HANA, {
      watched: 4,
      said: [GOOD, GOOD, OK, GOOD],
      missed: [0, 1, 0, 0],
    }),
    ...workOf(sintel, assignmentId, STUDENTS.MAI, {
      watched: 4,
      said: [OK, GOOD, GOOD, OK],
      missed: [1, 0, 0, 1],
    }),
    ...workOf(sintel, assignmentId, STUDENTS.MINH_ANH, {
      watched: 4,
      said: [GOOD, OK, GOOD, GOOD],
      missed: [0, 1, 0, 0],
    }),
    ...workOf(sintel, assignmentId, STUDENTS.KHOA, { watched: 2, said: [OK] }),
  ];
  return work.reduce(
    (current, [learnerId, command]) =>
      unwrap(applyVideoProgress(current, command, learnerId, FINISHED.WORKED_AT)),
    next,
  );
}

/** A lesson can only be given with an exam that still takes papers; this one closed since. */
function withClosedQuiz(model: InstructorModel, assignmentId: string, quizName: string): InstructorModel {
  const quiz = model.assessmentSessions.find((session) => session.settings.name === quizName);
  if (!quiz) throw new Error("Missing sample exam");
  return {
    ...model,
    videoAssignments: model.videoAssignments.map((assignment) =>
      assignment.id === assignmentId ? { ...assignment, quizSessionId: quiz.id } : assignment,
    ),
  };
}

const CHINESE_TITLE = "Sintel · luyện đọc tiếng Trung";
const DRAFT_TITLE = "Sintel · tự giới thiệu và hỏi thăm";
const UPLOAD_NAME = "Hoi thoai trong rung.mp4";
const AUTHORED_AT = "2026-12-02T08:40:00Z";
const DRAFTED_AT = "2026-12-03T01:20:00Z";

/** What the editor needs to show: a Chinese lesson, one from an uploaded file, and one not finished. */
function addAuthoringLessons(model: InstructorModel, owner: SampleOwner): InstructorModel {
  const sintel = findVideoFixture(STORY.SINTEL);
  if (!sintel) return model;
  const chinese = lessonFromView(sintel, CONTENT_LANGUAGES.ZH, SAMPLE_LOCALE);
  const upload = lessonFromUpload(UPLOAD_NAME, CONTENT_LANGUAGES.EN, undefined, SAMPLE_LOCALE);
  const draft = lessonFromView(sintel, CONTENT_LANGUAGES.EN, SAMPLE_LOCALE);
  return [
    { content: { ...chinese, title: CHINESE_TITLE }, isDraft: false, now: AUTHORED_AT },
    { content: { ...upload, title: "Hội thoại trong rừng" }, isDraft: false, now: AUTHORED_AT },
    { content: { ...draft, title: DRAFT_TITLE }, isDraft: true, now: DRAFTED_AT },
  ].reduce(
    (current, { content, isDraft, now }) =>
      unwrap(
        applyVideoLessonCommand(
          current,
          { kind: A.CREATE, content, isDraft },
          {
            persona: INSTRUCTOR_PERSONAS.PERSONAL,
            outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
            userId: owner.id,
            displayName: owner.name,
            now,
          },
        ),
      ),
    model,
  );
}

/**
 * The rest of Minh Anh's review deck, spread over the first three lessons and her own saved words. The
 * teacher account learns too, so its vocabulary page is not empty either.
 */
function addReviewStory(model: InstructorModel, owner: SampleOwner): InstructorModel {
  const words = [STUDENTS.MINH_ANH, owner.id].reduce(
    (current, learnerId) => addReviewFixtures(current, learnerId, CLASS_CLOCKS.INITIAL),
    model,
  );
  return addVideoPracticeFixtures(words, STUDENTS.MINH_ANH, CLASS_CLOCKS.INITIAL);
}

const IELTS = {
  CLASS: "personal-class-ielts",
  /** The open writing round of the IELTS class: the second lesson ends with it. */
  QUIZ_ROUND: "session-16",
  FIRST_OPENS_AT: "2026-11-24T01:00:00Z",
  FIRST_DUE_AT: "2026-12-01T16:00:00Z",
  FIRST_WORKED_AT: "2026-11-26T12:00:00Z",
  /** Past the due date: this student handed the first lesson in late. */
  FIRST_LATE_AT: "2026-12-02T11:20:00Z",
  SECOND_OPENS_AT: "2026-12-02T01:00:00Z",
  SECOND_DUE_AT: "2026-12-10T16:00:00Z",
  SECOND_WORKED_AT: "2026-12-02T14:00:00Z",
} as const;
const IELTS_STUDENTS = {
  NAM: "1041",
  TAM: "1042",
  CHAU: "1043",
  TUAN: "1044",
  SAM: "1005",
  PRIYA: "1012",
} as const;
const SPEAKING_TITLE = "Sprite Fright · hội thoại ngắn";
const SPEAKING_KEY_CUES = [9, 13, 19, 24];
const SINTEL_REVISION_KEY_CUES = [1, 3, 5, 9];
const SINTEL_REVISION_TITLE = "Sintel · luyện nghe từ vựng phiêu lưu";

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
  let next = lessonFor(model, STORY.SPRITE, SPEAKING_KEY_CUES, owner, SPEAKING_TITLE);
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
  next = withClosedQuiz(next, overdue, CLOSED_QUIZ_NAMES.IELTS);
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

  const firstWork: [string, VideoProgressCommand][] = [
    ...workOf(sintel, overdue, IELTS_STUDENTS.NAM, {
      watched: 4,
      said: [GOOD, OK, GOOD, GOOD],
      missed: [0, 1, 0, 0],
    }),
    ...workOf(sintel, overdue, IELTS_STUDENTS.TAM, { watched: 4, said: [OK, HARD], missed: [0, 6] }),
    ...workOf(sintel, overdue, IELTS_STUDENTS.CHAU, { watched: 1 }),
    // Did every step but was absent from the exam the lesson ends with.
    ...workOf(sintel, overdue, IELTS_STUDENTS.PRIYA, {
      watched: 4,
      said: [GOOD, GOOD, OK, OK],
      missed: [0, 0, 2, 1],
    }),
  ];
  const lateWork = workOf(sintel, overdue, IELTS_STUDENTS.SAM, {
    watched: 4,
    said: [GOOD, HARD, OK, GOOD],
    missed: [0, 5, 1, 2],
  });
  const secondWork: [string, VideoProgressCommand][] = [
    ...workOf(speaking, withQuiz, IELTS_STUDENTS.NAM, {
      watched: 4,
      said: [GOOD, GOOD, GOOD, OK],
      missed: [0, 1, 0, 1],
    }),
    ...workOf(speaking, withQuiz, IELTS_STUDENTS.TAM, {
      watched: 4,
      said: [OK, HARD, GOOD, HARD],
      missed: [2, 4, 0, 3],
    }),
    ...workOf(speaking, withQuiz, IELTS_STUDENTS.SAM, { watched: 4, said: [GOOD, HARD, OK, OK] }),
    ...workOf(speaking, withQuiz, IELTS_STUDENTS.CHAU, { watched: 1 }),
  ];
  const progressed = [
    ...firstWork.map((entry) => [...entry, IELTS.FIRST_WORKED_AT] as const),
    ...lateWork.map((entry) => [...entry, IELTS.FIRST_LATE_AT] as const),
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
