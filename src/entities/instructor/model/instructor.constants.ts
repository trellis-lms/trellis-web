export const MOCK_CONTENT_NAMESPACE_PREFIX = "workspace-";
export const INSTRUCTOR_PERSONAS = {
  PERSONAL: "personal",
  REVIEWER: "documentReviewer",
  INSTRUCTOR: "instructor",
  ASSISTANT: "assistant",
  UNRELATED: "unrelated",
  GRADER: "assistantGrader",
  READER: "reader",
  NONE: "none",
} as const;
export const INSTRUCTOR_CAPABILITIES = {
  DOCUMENT_READ: "readDocuments",
  DOCUMENT_WRITE: "writeDocuments",
  DOCUMENT_REVIEW: "reviewDocuments",
  LEARNER_READ: "readLearners",
  LEARNER_MANAGE: "manageLearners",
  ACTIVITY_READ: "readActivity",
  SUBMISSION_READ: "readSubmissions",
  GRADE_WRITE: "gradeSubmissions",
  GRADING_KEY_READ: "readGradingKeys",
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
export const INSTRUCTOR_SCOPES = { PERSONAL: "personal", ACADEMY: "academy", RESEARCH: "lab" } as const;
export const TEACHING_CONTEXTS = { PERSONAL: "personal", EXAMPLES: "examples" } as const;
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
