import type { CourseLanguage, CourseSkill } from "../learning.constants";
import type { QuestionDifficulty, QuestionKind } from "../studio/studio.constants";
import type { MatchingPayload, OrderingPayload } from "./question.interactions";
export type QuestionPayload = {
  matching?: MatchingPayload;
  ordering?: OrderingPayload;
  contentLanguage?: string;
  passage?: string;
  groupId?: string;
  manualGrading?: boolean;
  /** A `multiChoice` whose options are statements, each true or false; the correct ids are the true ones. */
  statementGroup?: boolean;
  prompt: string;
  kind: QuestionKind;
  points: number;
  difficulty: QuestionDifficulty;
  subject?: string;
  topic?: string;
  objective?: string;
  language?: CourseLanguage;
  skill?: CourseSkill;
  options: { id: string; text: string }[];
  correctOptionId: string;
  correctOptionIds?: string[];
  acceptedAnswers: string[];
  rationale: string;
};
