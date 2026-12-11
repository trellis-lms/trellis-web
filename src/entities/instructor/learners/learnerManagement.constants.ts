export const LEARNER_STATES = {
  PENDING: "pending",
  INVITED: "invited",
  ACTIVE: "active",
  REJECTED: "rejected",
  SUSPENDED: "suspended",
  CANCELLED: "cancelled",
} as const;
export const LEARNER_ACTIONS = {
  INVITE: "inviteLearner",
  APPROVE: "approveLearner",
  REJECT: "rejectLearner",
  SUSPEND: "suspendLearner",
  RESTORE: "restoreLearner",
  CANCEL: "cancelInvitation",
  RESEND: "resendInvitation",
} as const;
export const MANAGEMENT_ERRORS = {
  EMAIL: "learnerEmail",
  DUPLICATE: "learnerDuplicate",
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
  DELEGATION: "delegationChanged",
  GROUP: "groupChanged",
  RESOURCE: "resourceChanged",
  ACCESS: "accessChanged",
  IMPORT: "questionsImported",
} as const;
