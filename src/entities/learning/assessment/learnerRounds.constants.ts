/** Where a round stands for one student; each value is also an i18n key segment. */
export const LEARNER_ROUND_STATUSES = {
  TO_DO: "toDo",
  IN_PROGRESS: "inProgress",
  UPCOMING: "upcoming",
  HANDED_IN: "handedIn",
  MISSED: "missed",
} as const;
export type LearnerRoundStatus = (typeof LEARNER_ROUND_STATUSES)[keyof typeof LEARNER_ROUND_STATUSES];

/** What the teacher gave: a round of an exam, or a video lesson. */
export const LEARNER_ROUND_KINDS = { EXAM: "exam", VIDEO: "video" } as const;
export type LearnerRoundKind = (typeof LEARNER_ROUND_KINDS)[keyof typeof LEARNER_ROUND_KINDS];

/** What a student sees of a hand-in: nothing until the teacher publishes. */
export const LEARNER_RESULT_STATUSES = { WAITING: "waiting", RELEASED: "released" } as const;
export type LearnerResultStatus = (typeof LEARNER_RESULT_STATUSES)[keyof typeof LEARNER_RESULT_STATUSES];
