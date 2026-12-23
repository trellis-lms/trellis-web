export const QUESTION_BANK_API = {
  BANKS: "/api/question-banks",
  BANK: "/api/question-banks/:id",
  BANK_ARCHIVE: "/api/question-banks/:id/archive",
  QUESTIONS: "/api/questions",
  QUESTION: "/api/questions/:id",
  QUESTION_REVISIONS: "/api/questions/:id/revisions",
  EXAMS: "/api/question-sets",
  EXAM: "/api/question-sets/:id",
  EXAM_CONTENT: "/api/question-sets/:id/content",
  EXAM_COPIES: "/api/question-sets/:id/question-copies",
  EXAM_REVISIONS: "/api/question-sets/:id/revisions",
  EXAM_REVISION: "/api/question-sets/:id/revisions/:number",
} as const;

/** The name the server gives the bank it creates for a teacher (`QuestionBank.DEFAULT_NAME`). */
export const DEFAULT_BANK_SERVER_NAME = "Câu hỏi của tôi";

export const QUESTION_PAGE_SIZE = 20;
/** The largest page the backend serves; the exam editor's bank list reads one of these. */
export const QUESTION_PAGE_MAX = 100;
export const EXAM_PAGE_SIZE = 24;

/** Backend codes that have their own sentence; everything else maps by status. */
export const QUESTION_BANK_ERROR_MESSAGES = {
  ASSESSMENT_VERSION_MISMATCH: "instructor.live.conflict",
  CONCURRENT_MODIFICATION: "instructor.live.conflict",
  QUESTION_SET_NOTHING_TO_COPY: "instructor.live.copy.nothing",
} as const;
