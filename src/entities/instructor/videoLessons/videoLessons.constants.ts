/** What the teacher can do to a video lesson. */
export const VIDEO_LESSON_ACTIONS = { CREATE: "create", ASSIGN: "assign" } as const;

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

export const VIDEO_LESSON_ID_PREFIX = "video-lesson-";
export const VIDEO_ASSIGNMENT_ID_PREFIX = "video-assignment-";
