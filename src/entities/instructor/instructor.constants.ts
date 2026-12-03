export const INSTRUCTOR_PERSONAS = {
  INSTRUCTOR: "instructor",
  ASSISTANT: "assistant",
  UNRELATED: "unrelated",
  READER: "reader",
  NONE: "none",
} as const;
export const INSTRUCTOR_CAPABILITIES = {
  GROUP_READ: "readTeachingGroups",
  COURSE_ASSIGN: "assignCourses",
  COURSE_READ: "readCourse",
  CONTENT_WRITE: "editContent",
  QUESTION_READ: "readQuestions",
  QUESTION_WRITE: "editQuestions",
  ANSWER_READ: "readAnswerKeys",
  ASSESSMENT_WRITE: "editAssessments",
  COURSE_PUBLISH: "publishCourse",
} as const;
export const INSTRUCTOR_SCOPES = { ACADEMY: "academy", RESEARCH: "lab" } as const;
export const INSTRUCTOR_ERRORS = {
  NOT_FOUND: "notFound",
  FORBIDDEN: "forbidden",
  REQUIRED: "required",
  DURATION: "duration",
  CONFLICT: "conflict",
  FAILURE: "failure",
} as const;
export const INSTRUCTOR_OUTCOMES = { SUCCESS: "success", FAILURE: "failure", CONFLICT: "conflict" } as const;
export const INSTRUCTOR_NOW = "2026-12-03T02:00:00Z";
export const INSTRUCTOR_MIN_LESSON_MINUTES = 1;
export const INSTRUCTOR_MAX_LESSON_MINUTES = 240;
export const INSTRUCTOR_ACTION_DELAY = 350;
export const INSTRUCTOR_COURSE_IDS = {
  CHINESE: "chinese-for-beginners",
  ENGLISH: "english-everyday-communication",
  RESEARCH: "business-chinese",
} as const;
