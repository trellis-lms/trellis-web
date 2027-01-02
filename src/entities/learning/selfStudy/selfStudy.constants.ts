import { MEDIA_ERROR_CODES } from "@/entities/media/media.constants";
import type { ErrorMessageMap } from "@/shared/api/errors";
import type { components } from "@/shared/api/generated/openapi";

type State = components["schemas"]["QuestionProgressView"]["state"];

/** Limits a student's own set must keep, as the backend checks them. */
export const SELF_STUDY_LIMITS = { TITLE: 120, SUBJECT: 60, TEXT: 50_000, QUESTIONS: 1_000 } as const;
/** Prefix of the set ids of the sample store. */
export const SELF_STUDY_ID_PREFIX = "self-study";
/** Prefix of the client's id of one practice run; the backend takes letters, digits, "_" and "-". */
export const PRACTICE_RUN_ID_PREFIX = "run-";
/** Where a question stands for its author: known on its latest turn, missed on it, or never turned. */
export const QUESTION_STATES = { KNOWN: "KNOWN", MISSED: "MISSED", NEW: "NEW" } as const satisfies Record<
  State,
  State
>;

/** How a run was played: the server marks a quiz and scores a race; flashcards are the learner's verdicts. */
export const PRACTICE_RUN_MODES = { QUIZ: "QUIZ", RACE: "RACE", FLASHCARD: "FLASHCARD" } as const;

export const SELF_STUDY_API = {
  SETS: "/api/me/practice-sets",
  SUMMARY: "/api/me/practice-sets/summary",
  SET: "/api/me/practice-sets/:id",
  RUNS: "/api/me/practice-sets/:id/runs",
  CHECK: "/api/me/practice-sets/:id/questions/:questionId/check",
  PROGRESS: "/api/me/practice-sets/:id/progress",
} as const;

export const SELF_STUDY_ERRORS = {
  NOT_FOUND: "PRACTICE_SET_NOT_FOUND",
  VERSION_MISMATCH: "ASSESSMENT_VERSION_MISMATCH",
  RUN_CONFLICT: "PRACTICE_RUN_CONFLICT",
  QUESTION_NOT_FOUND: "PRACTICE_QUESTION_NOT_FOUND",
  VALIDATION_FAILED: "VALIDATION_FAILED",
} as const;

export const SELF_STUDY_ERROR_MESSAGES: ErrorMessageMap = {
  [SELF_STUDY_ERRORS.NOT_FOUND]: "selfStudy.errors.notFound",
  [SELF_STUDY_ERRORS.VERSION_MISMATCH]: "selfStudy.errors.changed",
  [SELF_STUDY_ERRORS.RUN_CONFLICT]: "selfStudy.errors.runConflict",
  [SELF_STUDY_ERRORS.QUESTION_NOT_FOUND]: "selfStudy.errors.questionGone",
};

/** The picture refusals a save of a set can meet, worded for a set rather than an exam. */
export const PRACTICE_PICTURE_ERROR_MESSAGES = {
  [MEDIA_ERROR_CODES.REF_NOT_FOUND]: "selfStudy.pictures.notFound",
  [MEDIA_ERROR_CODES.TOO_LARGE]: "selfStudy.pictures.tooLarge",
  [MEDIA_ERROR_CODES.TYPE_NOT_ALLOWED]: "selfStudy.pictures.type",
  [MEDIA_ERROR_CODES.UPLOAD_INCOMPLETE]: "selfStudy.pictures.upload",
  [MEDIA_ERROR_CODES.STORAGE_UNAVAILABLE]: "selfStudy.pictures.storage",
} as const;
