export const LEARNER_STATES = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
} as const;
export const LEARNER_ACTIONS = {
  SUSPEND: "suspendLearner",
  RESTORE: "restoreLearner",
} as const;
export const MANAGEMENT_ERRORS = {
  STATE: "learnerState",
  REASON: "learnerReason",
} as const;
export const MANAGEMENT_FILTER_ALL = "all";
export const ACTIVITY_KINDS = {
  LESSON: "lessonSaved",
  COURSE: "courseChanged",
  QUESTION: "questionChanged",
  ASSIGNMENT: "assignmentChanged",
  GRADE: "gradeRecorded",
  GROUP: "groupChanged",
  RESOURCE: "resourceChanged",
  ACCESS: "accessChanged",
  IMPORT: "questionsImported",
} as const;
