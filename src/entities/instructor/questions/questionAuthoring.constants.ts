export {
  AUTHORING_QUESTION_KINDS,
  BOOLEAN_OPTIONS,
  QUESTION_ERRORS,
  QUESTION_MIN_OPTIONS,
  QUESTION_MAX_OPTIONS,
  QUESTION_MIN_POINTS,
  QUESTION_MAX_POINTS,
} from "@/entities/learning/assessment/question.constants";
export const QUESTION_ACTIONS = {
  CREATE: "createQuestion",
  SAVE: "saveQuestion",
  REVISE: "reviseQuestion",
  ADD: "addQuestion",
  REMOVE: "removeQuestion",
  PIN: "pinQuestion",
} as const;
export const QUESTION_FILTER_ALL = "all";
export const QUESTION_FILTER_STATES = {
  ALL: QUESTION_FILTER_ALL,
  DRAFT: "draft",
  FROZEN: "frozen",
  VIEW_ONLY: "viewOnly",
} as const;
export const NEW_QUESTION_DRAFT_KEY = "newQuestion";
export const QUESTION_USE_KINDS = {
  STANDALONE: "standalone",
  ASSESSMENT: "assessment",
  EDITION: "edition",
  ATTEMPT: "attempt",
  ARCHIVED: "archived",
} as const;

export const newQuestionDraftKey = (bankId: string | undefined) =>
  `${NEW_QUESTION_DRAFT_KEY}:${bankId ?? ""}`;
