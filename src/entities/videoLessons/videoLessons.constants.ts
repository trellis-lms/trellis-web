/** The code a student gets for an assignment their teacher took back. */
export const VIDEO_ASSIGNMENT_CANCELLED = "VIDEO_ASSIGNMENT_CANCELLED";

export const VIDEO_LESSONS_API = {
  LESSONS: "/api/video-lessons",
  TOTALS: "/api/video-lessons/totals",
  LESSON: "/api/video-lessons/:id",
  DRAFT: "/api/video-lessons/:id/draft",
  REVISIONS: "/api/video-lessons/:id/revisions",
  EMBEDDING: "/api/video-lessons/:id/embedding",
  LESSON_ASSIGNMENTS: "/api/video-lessons/:id/assignments",
  ASSIGNMENTS: "/api/video-assignments",
  CARD_FIGURES: "/api/video-assignments/card-figures",
  ASSIGNMENT: "/api/video-assignments/:id",
  STUDENTS: "/api/video-assignments/:id/students",
  STUDENT: "/api/video-assignments/:id/students/:studentId",
  REMINDERS: "/api/video-assignments/:id/reminders",
  DUE_DATE: "/api/video-assignments/:id/due-date",
  CANCEL: "/api/video-assignments/:id/cancel",
  MINE: "/api/me/video-assignments/:id",
  MY_WATCHED: "/api/me/video-assignments/:id/sentences/:cueIndex/watched",
  MY_ANSWERS: "/api/me/video-assignments/:id/sentences/:cueIndex/answers",
  MY_WORD: "/api/me/video-assignments/:id/words/:wordId",
} as const;

export const LESSON_PAGE_SIZE = 12;
export const ASSIGNMENT_PAGE_SIZE = 20;
export const ROSTER_STUDENT_PAGE_SIZE = 20;
/** A lesson's assignments fill a picker, which offers every one: as few requests as the server allows. */
export const ASSIGNMENT_PICKER_PAGE_SIZE = 100;
/** Lessons not finished yet, shown beside the form for a new one. */
export const DRAFT_SHELF_SIZE = 5;

export const VIDEO_LESSON_ERROR_CODES = {
  ALREADY_GIVEN: "VIDEO_ASSIGNMENT_ALREADY_GIVEN",
  VERSION_MISMATCH: "VIDEO_LESSON_VERSION_MISMATCH",
} as const;

/** Backend codes that have their own sentence; everything else maps by status. */
export const VIDEO_LESSON_ERROR_MESSAGES = {
  VIDEO_LESSON_NOT_FOUND: "videoLessons.errors.notFound",
  VIDEO_LESSON_VERSION_MISMATCH: "videoLessons.errors.conflict",
  VIDEO_LESSON_INVALID: "videoLessons.errors.required",
  VIDEO_ASSIGNMENT_NOT_FOUND: "videoLessons.errors.notFound",
  VIDEO_ASSIGNMENT_NOT_SAVED: "videoLessons.errors.notSaved",
  VIDEO_ASSIGNMENT_EMBED_REFUSED: "videoLessons.errors.embedRefused",
  VIDEO_ASSIGNMENT_CLASS_NOT_FOUND: "videoLessons.errors.notFound",
  VIDEO_ASSIGNMENT_CLASS_ARCHIVED: "videoLessons.errors.classArchived",
  VIDEO_ASSIGNMENT_ALREADY_GIVEN: "videoLessons.errors.alreadyGiven",
  VIDEO_ASSIGNMENT_QUIZ_NOT_FOUND: "videoLessons.errors.quizNotUsable",
  VIDEO_ASSIGNMENT_QUIZ_NOT_USABLE: "videoLessons.errors.quizNotUsable",
  VIDEO_ASSIGNMENT_CANCELLED: "videoLessons.errors.cancelled",
  VIDEO_ASSIGNMENT_CHANGED: "videoLessons.errors.conflict",
  VIDEO_ASSIGNMENT_NOT_OPEN: "videoLessons.errors.notOpen",
  VIDEO_ASSIGNMENT_ALL_FINISHED: "videoLessons.errors.allFinished",
  VIDEO_ASSIGNMENT_STUDENT_FINISHED: "videoLessons.errors.studentFinished",
  VIDEO_ASSIGNMENT_STUDENT_NOT_FOUND: "videoLessons.errors.studentGone",
} as const;
