import type { RecallLog } from "../library/flashcard.types";
import type { PracticeEntry } from "../library/practiceLibrary.types";
import type {
  LEARNER_PERSONAS,
  LEARNER_ACCESS,
  LEARNER_OUTCOMES,
  LEARNER_ERRORS,
} from "./learnerPreview.constants";
export type LearnerPersona = (typeof LEARNER_PERSONAS)[keyof typeof LEARNER_PERSONAS];
export type LearnerAccess = (typeof LEARNER_ACCESS)[keyof typeof LEARNER_ACCESS];
export type LearnerOutcome = (typeof LEARNER_OUTCOMES)[keyof typeof LEARNER_OUTCOMES];
export type LearnerError = (typeof LEARNER_ERRORS)[keyof typeof LEARNER_ERRORS];
export type LearnerPreviewModel = {
  library: PracticeEntry[];
  recallLog: RecallLog[];
  revision: number;
};
