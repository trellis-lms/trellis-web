import type { RecallRating } from "@/entities/learning/library/flashcard.types";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import type { VIDEO_LESSON_ACTIONS, VIDEO_PROGRESS_ACTIONS, VideoStep } from "./videoLessons.constants";

/** A word the teacher wants the class to learn, with the sentence of the video it comes from. */
export type VideoLessonWord = { id: string; word: string; meaning: string; sentence: string };

/** A YouTube video turned into a lesson: its transcript, the sentences that matter, and the words. */
export type VideoLesson = {
  id: string;
  ownerId: string;
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
  /** The language spoken in the video, a `CONTENT_LANGUAGES` value. */
  language: string;
  cues: TranscriptSegment[];
  /** Indexes into `cues`, in transcript order. Shadowing and dictation work on these sentences. */
  keyCueIndexes: number[];
  vocabulary: VideoLessonWord[];
  createdAt: string;
  revision: number;
};

/** One time the lesson was given to one or more classes. */
export type VideoAssignment = {
  id: string;
  lessonId: string;
  cohortIds: string[];
  opensAt: string;
  dueAt: string;
  /** IANA zone the teacher chose the times in; the instants above are UTC. */
  timeZone: string;
  steps: VideoStep[];
  /** An exam round of the same classes the student hands in after the steps; the lesson is done only then. */
  quizSessionId?: string;
  createdAt: string;
};

/** One student's work on one assignment. Absent until the student does something. */
export type VideoProgress = {
  assignmentId: string;
  learnerId: string;
  /** Key sentences the student played. */
  watchedCueIndexes: number[];
  /** Key sentences the student said along with the video. */
  shadowedCueIndexes: number[];
  /** Best dictation accuracy (0–100) per key sentence index. */
  dictation: Record<string, number>;
  savedWordIds: string[];
  updatedAt: string;
  completedAt?: string;
};

export type VideoLessonDraft = {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
  language: string;
  cues: TranscriptSegment[];
  keyCueIndexes: number[];
  vocabulary: VideoLessonWord[];
};

export type VideoLessonCommand =
  | ({ kind: typeof VIDEO_LESSON_ACTIONS.CREATE } & VideoLessonDraft)
  | {
      kind: typeof VIDEO_LESSON_ACTIONS.ASSIGN;
      lessonId: string;
      cohortIds: string[];
      opensAt: string;
      dueAt: string;
      timeZone?: string;
      steps: VideoStep[];
      quizSessionId?: string;
    };

export type VideoProgressCommand = { assignmentId: string } & (
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.WATCH; cueIndex: number }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.SHADOW; cueIndex: number }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.DICTATE; cueIndex: number; accuracy: number }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.TOGGLE_WORD; wordId: string }
);

/** Where one saved word stands in a student's review schedule; a saved word with no row is due now. */
export type WordReview = {
  learnerId: string;
  lessonId: string;
  wordId: string;
  dueAt: string;
  revision: number;
  lastRating?: RecallRating;
  reviewedAt?: string;
};

export type WordReviewLog = {
  /** The client's id for this rating, so a retried request records it once. */
  id: string;
  learnerId: string;
  lessonId: string;
  wordId: string;
  word: string;
  rating: RecallRating;
  reviewedAt: string;
  dueAt: string;
  previousRevision: number;
};

export type WordReviewCommand = {
  lessonId: string;
  wordId: string;
  clientReviewId: string;
  rating: RecallRating;
  expectedRevision: number;
};
