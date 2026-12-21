import type {
  InstructorError,
  InstructorModel,
  InstructorScope,
} from "@/entities/instructor/model/instructor.types";
import type { ASSESSMENT_SOURCE_KINDS, DEFINITION_ACTIONS } from "./assessmentDefinition.constants";
import type { ExamKeyTerm } from "./examKeyTerms.types";
import type { SCORING_POLICIES } from "./scoring.constants";
export type StandaloneAssessmentSource = {
  kind: typeof ASSESSMENT_SOURCE_KINDS.STANDALONE;
  assessmentId: string;
  pinnedRevisionId: string;
};
/** Every round delivers a standalone exam; the other sources went with courses, packs and workbooks. */
export type AssessmentSource = StandaloneAssessmentSource;
export type StandaloneAssessmentRevision = Readonly<{
  id: string;
  number: number;
  title: string;
  bankId: string;
  at: string;
  questionRevisionIds: readonly string[];
  pointUnits: Readonly<Record<string, number>>;
  rubricIds: Readonly<Record<string, string>>;
  scoringPolicy: typeof SCORING_POLICIES.HUNDREDTHS;
}>;
export type StandaloneAssessment = {
  id: string;
  ownerId: string;
  scope: InstructorScope;
  revision: number;
  revisions: StandaloneAssessmentRevision[];
  /** A study aid next to the paper: editing it does not raise `revision` or add to `revisions`. */
  keyTerms: ExamKeyTerm[];
  /** Counts every term ever added, so a removed term's id is never given to a new one. */
  keyTermSequence: number;
};
export type DefinitionCommand = {
  kind: typeof DEFINITION_ACTIONS.PUBLISH;
  assessmentId: string | null;
  expectedRevision: number;
  bankId: string;
  title: string;
  questionRevisionIds: string[];
  totalPoints: number;
  rubricLabel: string;
};
/** Takes questions of one exam into another exam of the same owner (a new revision) or into a new exam. */
export type CopyExamQuestionsCommand = {
  kind: typeof DEFINITION_ACTIONS.COPY_QUESTIONS;
  sourceAssessmentId: string;
  /** Question revisions of the source exam's latest revision. */
  questionRevisionIds: string[];
  /** The exam that receives the questions; `null` makes a new exam named `newTitle`. */
  targetAssessmentId: string | null;
  newTitle: string;
};
export type CopyExamQuestionsResult =
  { ok: true; model: InstructorModel; assessmentId: string } | { ok: false; error: InstructorError };
