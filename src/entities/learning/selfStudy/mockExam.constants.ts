import type { ErrorMessageMap } from "@/shared/api/errors";
import type { MockExamQuestion, MockMark } from "./mockExam.types";

export const MOCK_EXAM_API = {
  EXAMS: "/api/me/practice-sets/:id/mock-exams",
  EXAM: "/api/me/practice-sets/:id/mock-exams/:examId",
  ANSWERS: "/api/me/practice-sets/:id/mock-exams/:examId/answers",
  SUBMIT: "/api/me/practice-sets/:id/mock-exams/:examId/submit",
} as const;

export const MOCK_EXAM_ERRORS = {
  NOT_FOUND: "MOCK_EXAM_NOT_FOUND",
  CLOSED: "MOCK_EXAM_CLOSED",
  CONFLICT: "MOCK_EXAM_CONFLICT",
  EMPTY: "MOCK_EXAM_EMPTY",
} as const;

export const MOCK_EXAM_ERROR_MESSAGES: ErrorMessageMap = {
  [MOCK_EXAM_ERRORS.NOT_FOUND]: "selfStudy.mock.errors.notFound",
  [MOCK_EXAM_ERRORS.CLOSED]: "selfStudy.mock.errors.closed",
  [MOCK_EXAM_ERRORS.CONFLICT]: "selfStudy.mock.errors.conflict",
  [MOCK_EXAM_ERRORS.EMPTY]: "selfStudy.mock.errors.empty",
};

export const MOCK_KINDS = {
  SINGLE: "SINGLE",
  MULTIPLE: "MULTIPLE",
  STATEMENTS: "STATEMENTS",
  FILL_BLANK: "FILL_BLANK",
  ESSAY: "ESSAY",
} as const satisfies Partial<Record<string, MockExamQuestion["kind"]>>;

export const MOCK_MARKS = {
  CORRECT: "CORRECT",
  PARTIAL: "PARTIAL",
  WRONG: "WRONG",
  SELF_CHECK: "SELF_CHECK",
} as const satisfies Record<MockMark, MockMark>;

/** The longest time limit the backend takes. */
export const MOCK_MAX_MINUTES = 300;
export const MOCK_HISTORY_PAGE_SIZE = 10;
export const MOCK_ATTEMPT_ID_PREFIX = "mock-";
/** How long typing rests before the answers go to the server. */
export const MOCK_SAVE_DELAY_MS = 800;
/** Local copy of answers not yet on the server, per exam. */
export const MOCK_DRAFT_KEY_PREFIX = "trellis.mockExamDraft.";
