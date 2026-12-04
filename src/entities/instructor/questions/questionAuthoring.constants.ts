import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
export const AUTHORING_QUESTION_KINDS = Object.values(QUESTION_KINDS);
export const BOOLEAN_OPTIONS = [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
] as const;
export const QUESTION_ACTIONS = {
  CREATE: "createQuestion",
  SAVE: "saveQuestion",
  REVISE: "reviseQuestion",
  ADD: "addQuestion",
  REMOVE: "removeQuestion",
  PIN: "pinQuestion",
} as const;
export const QUESTION_ERRORS = {
  REQUIRED: "questionRequired",
  POINTS: "questionPoints",
  OPTIONS: "questionOptions",
  KEY: "questionKey",
  ANSWERS: "questionAnswers",
  UNSUPPORTED: "questionUnsupported",
  FROZEN: "questionFrozen",
  EXISTS: "questionDraftExists",
  LANGUAGE: "questionLanguage",
  UNSAVED: "questionUnsaved",
  CONFIRM: "questionConfirm",
} as const;
export const QUESTION_FILTER_ALL = "all";
export const QUESTION_FILTER_STATES = {
  ALL: QUESTION_FILTER_ALL,
  DRAFT: "draft",
  FROZEN: "frozen",
  VIEW_ONLY: "viewOnly",
} as const;
export const QUESTION_MIN_OPTIONS = 2;
export const QUESTION_MAX_OPTIONS = 6;
export const QUESTION_MIN_POINTS = 1;
export const QUESTION_MAX_POINTS = 100;
export const NEW_QUESTION_DRAFT_KEY = "newQuestion";
export const QUESTION_USE_KINDS = {
  ASSESSMENT: "assessment",
  EDITION: "edition",
  ATTEMPT: "attempt",
  ARCHIVED: "archived",
} as const;
