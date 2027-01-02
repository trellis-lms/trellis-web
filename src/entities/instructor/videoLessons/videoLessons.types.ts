import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import type { SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { ReadingStyle } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import type { Reminder } from "../inbox/inbox.types";
import type {
  CueFlag,
  VIDEO_LESSON_ACTIONS,
  VIDEO_PROGRESS_ACTIONS,
  VideoStep,
} from "./videoLessons.constants";

/** A word the teacher wants the class to learn, with the sentence of the video it comes from. */
export type VideoLessonWord = { id: string; word: string; meaning: string; sentence: string };

/** What a lesson is made of: its transcript, the sentences that matter, and the words. */
export type VideoLessonDraft = {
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
  /** Why a cue deserves a second look, by cue index as text. Only advice: a lesson is saved with flags in it. */
  cueFlags: Partial<Record<string, CueFlag>>;
  /** The file name, for a video the teacher uploaded rather than linked. */
  uploadName?: string;
  /** The script the captions came in, when the teacher switched a Chinese lesson to the other one. */
  convertedFrom?: string;
  /** How a Chinese lesson shows its readings. */
  reading?: ReadingStyle;
  /** The server's transcript the cues came from; absent for a teacher's own caption file. */
  transcriptId?: string;
  /** Kept by the server: the sample dictionary must not fill in its readings. */
  isStored?: true;
};

/** A video turned into a lesson. */
export type VideoLesson = VideoLessonDraft & {
  id: string;
  ownerId: string;
  /** Never saved as a lesson yet: only its teacher sees it and it cannot be assigned. */
  isDraft: boolean;
  /** Edits to a saved lesson that the teacher has not saved yet. */
  pending?: { content: VideoLessonDraft; at: string };
  createdAt: string;
  updatedAt: string;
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
  /** The content this class works on, kept from the moment the teacher saved a newer version of the lesson. */
  pinned?: VideoLessonDraft;
  /** Oldest first. */
  reminders?: Reminder[];
  /** When the due date was last moved. */
  dueChangedAt?: string;
  /** Taken away from the students; the teacher still reads their work. */
  cancelledAt?: string;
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

export type VideoLessonCommand =
  | { kind: typeof VIDEO_LESSON_ACTIONS.CREATE; content: VideoLessonDraft; isDraft: boolean }
  | { kind: typeof VIDEO_LESSON_ACTIONS.SAVE_DRAFT; lessonId: string; content: VideoLessonDraft }
  | { kind: typeof VIDEO_LESSON_ACTIONS.SAVE; lessonId: string; content: VideoLessonDraft }
  | { kind: typeof VIDEO_LESSON_ACTIONS.DISCARD; lessonId: string }
  | { kind: typeof VIDEO_LESSON_ACTIONS.CHANGE_DUE; lessonId: string; assignmentId: string; dueAt: string }
  | { kind: typeof VIDEO_LESSON_ACTIONS.CANCEL; lessonId: string; assignmentId: string }
  | {
      kind: typeof VIDEO_LESSON_ACTIONS.REMIND;
      lessonId: string;
      assignmentId: string;
      studentIds: string[];
      text: string;
    }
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
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.DICTATE; cueIndex: number; result: ExerciseResult }
  | { kind: typeof VIDEO_PROGRESS_ACTIONS.TOGGLE_WORD; wordId: string }
);
