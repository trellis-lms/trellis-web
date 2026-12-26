import { CONTENT_LANGUAGES, FAILURE_CODES } from "@/entities/learning/videoStudy/videoStudy.constants";
/** What the teacher can do to a video lesson. */
export const VIDEO_LESSON_ACTIONS = {
  CREATE: "create",
  /** Keeps unsaved edits; a lesson already saved stays as it was for everyone else. */
  SAVE_DRAFT: "saveDraft",
  SAVE: "save",
  /** Drops unsaved edits; a lesson never saved goes away with them. */
  DISCARD: "discard",
  ASSIGN: "assign",
  /** Nudges students of an assignment who have not finished; it reaches them in the bell. */
  REMIND: "remind",
  CHANGE_DUE: "changeDue",
  /** Takes an assignment away from its students; nothing is deleted. */
  CANCEL: "cancel",
} as const;

/** What only a video lesson can be refused for. Each value is also an i18n key segment. */
export const VIDEO_LESSON_ERRORS = {
  /** One of the classes still has the lesson open. */
  ALREADY_GIVEN: "alreadyGiven",
} as const;
export type VideoLessonError = (typeof VIDEO_LESSON_ERRORS)[keyof typeof VIDEO_LESSON_ERRORS];

/** Why a caption deserves a second look. Each value is also an i18n key segment. */
export const CUE_FLAGS = { UNCLEAR: "unclear", LONG: "long" } as const;
export type CueFlag = (typeof CUE_FLAGS)[keyof typeof CUE_FLAGS];
/** More words than this and a student cannot hold the sentence in memory to say or write it. */
export const LONG_CUE_WORDS = 12;

/** How many key sentences are picked for the teacher when a video becomes a lesson. */
export const SUGGESTED_KEY_SENTENCES = 8;

/**
 * The steps a teacher can require when assigning a lesson. Each value is also an i18n key segment.
 * The end-of-lesson quiz (an attached exam) comes with the results work in P4.
 */
export const VIDEO_STEPS = { WATCH: "watch", SHADOW: "shadow", DICTATION: "dictation" } as const;
export type VideoStep = (typeof VIDEO_STEPS)[keyof typeof VIDEO_STEPS];
export const VIDEO_STEP_ORDER: readonly VideoStep[] = Object.values(VIDEO_STEPS);

/** What a student's work on a lesson records. */
export const VIDEO_PROGRESS_ACTIONS = {
  WATCH: "watch",
  SHADOW: "shadow",
  DICTATE: "dictate",
  TOGGLE_WORD: "toggleWord",
} as const;

export const VIDEO_LESSON_LIMITS = {
  TITLE: 160,
  KEY_SENTENCES: 12,
  WORDS: 30,
  WORD: 60,
  MEANING: 200,
} as const;

/** Where a student stands on one assignment, as the teacher's roster shows it. */
export const VIDEO_PROGRESS_STATES = {
  NOT_STARTED: "notStarted",
  STARTED: "started",
  COMPLETED: "completed",
} as const;
export type VideoProgressState = (typeof VIDEO_PROGRESS_STATES)[keyof typeof VIDEO_PROGRESS_STATES];

/**
 * How the teacher's roster reads a student: the progress state against the due date. The order is the
 * order of the roster, the students to remind first.
 */
export const ROSTER_STATUSES = {
  OVERDUE: "overdue",
  NOT_STARTED: "notStarted",
  STARTED: "started",
  QUIZ_MISSED: "quizMissed",
  COMPLETED_LATE: "completedLate",
  COMPLETED: "completed",
} as const;
export type RosterStatus = (typeof ROSTER_STATUSES)[keyof typeof ROSTER_STATUSES];
/** Finished counts whether or not it was on time. */
export const FINISHED_STATUSES: ReadonlySet<RosterStatus> = new Set([
  ROSTER_STATUSES.COMPLETED,
  ROSTER_STATUSES.COMPLETED_LATE,
]);
export const ROSTER_ORDER: readonly RosterStatus[] = Object.values(ROSTER_STATUSES);

/** Where a student stands with the exam a lesson ends with; `none` also covers an exam the teacher cancelled. */
export const QUIZ_STANDINGS = {
  NONE: "none",
  WAITING: "waiting",
  HANDED_IN: "handedIn",
  MISSED: "missed",
} as const;
export type QuizStanding = (typeof QUIZ_STANDINGS)[keyof typeof QUIZ_STANDINGS];

/** With fewer students a "weak sentence" would say more about one person than about the class. */
export const WEAK_SENTENCE_MIN_STUDENTS = 3;
/** One student struggling is that student's problem, not a sentence to teach the class again. */
export const WEAK_SENTENCE_MIN_WEAK = 2;

/** What one key sentence takes in each step, for the "about N minutes" a student and a teacher read. */
export const STEP_SECONDS_PER_SENTENCE: Record<VideoStep, number> = { watch: 15, shadow: 50, dictation: 60 };

export const VIDEO_LESSON_ID_PREFIX = "video-lesson-";
export const VIDEO_ASSIGNMENT_ID_PREFIX = "video-assignment-";

/** Why a pasted link did not become a lesson. Each value is also an i18n key segment. */
export const LOOKUP_FAILURES = {
  NO_CAPTIONS: FAILURE_CODES.NO_CAPTIONS,
  LANGUAGE_MISSING: FAILURE_CODES.LANGUAGE_UNAVAILABLE,
  UNAVAILABLE: FAILURE_CODES.VIDEO_UNAVAILABLE,
  NOT_EMBEDDABLE: "notEmbeddable",
  /** The caption service did not answer; the same link may work later. */
  SERVICE: "serviceDown",
} as const;
export type LookupFailure = (typeof LOOKUP_FAILURES)[keyof typeof LOOKUP_FAILURES];

/** Languages a teacher can make a lesson in. */
export const LESSON_LANGUAGES: readonly string[] = [
  CONTENT_LANGUAGES.EN,
  CONTENT_LANGUAGES.ZH,
  CONTENT_LANGUAGES.JA,
  CONTENT_LANGUAGES.KO,
  CONTENT_LANGUAGES.ES,
  CONTENT_LANGUAGES.FR,
];
