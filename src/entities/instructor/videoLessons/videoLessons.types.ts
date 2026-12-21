import type { SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";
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
  /** What each cue means, in the class's own language and in the order of `cues`; empty when nobody wrote it. */
  translations: string[];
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
  steps: VideoStep[];
  /** An exam round of the same classes the student hands in after the steps; the lesson is done only then. */
  quizSessionId?: string;
  createdAt: string;
};

/** How a student said one sentence: their own latest verdict. The recording never leaves their device. */
export type SpokenSentence = { rating: SelfRating; tries: number };
/** How a student wrote one sentence down: the best accuracy (0–100) over every try. */
export type WrittenSentence = { best: number; tries: number };

/** One student's work on one assignment. Absent until the student does something. */
export type VideoProgress = {
  assignmentId: string;
  learnerId: string;
  /** Key sentences the student played. */
  watchedCueIndexes: number[];
  /** By key sentence index. A sentence is said once the student has rated it. */
  spoken: Record<string, SpokenSentence>;
  /** By key sentence index. */
  written: Record<string, WrittenSentence>;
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
  translations: string[];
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
      steps: VideoStep[];
      quizSessionId?: string;
    };

export type VideoProgressCommand = { assignmentId: string } & (
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.WATCH; cueIndex: number }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.SHADOW; cueIndex: number; rating: SelfRating }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.DICTATE; cueIndex: number; typed: string }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.TOGGLE_WORD; wordId: string }
);
