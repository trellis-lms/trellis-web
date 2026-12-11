import { QUESTION_KINDS } from "../studio/studio.constants";
export const AUTHORING_QUESTION_KINDS = Object.values(QUESTION_KINDS);
export const BOOLEAN_OPTIONS = [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
] as const;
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
export const QUESTION_MIN_OPTIONS = 2;
export const QUESTION_MAX_OPTIONS = 6;
export const QUESTION_MIN_POINTS = 0.01;
export const QUESTION_MAX_POINTS = 100;
