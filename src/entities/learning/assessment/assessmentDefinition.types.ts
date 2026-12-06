import type { ClassroomSource } from "../classroom/classroom.types";
import type { StudyPackAssessmentSource } from "../studyPacks/studyPack.types";
import type { InstructorScope } from "@/entities/instructor/model/instructor.types";
import type { ASSESSMENT_SOURCE_KINDS, DEFINITION_ACTIONS } from "./assessmentDefinition.constants";
import type { SCORING_POLICIES } from "./scoring.constants";
export type CourseAssessmentSource = {
  kind: typeof ASSESSMENT_SOURCE_KINDS.COURSE;
  courseSlug: string;
  versionId: string;
  assessmentId: string;
};
export type StandaloneAssessmentSource = {
  kind: typeof ASSESSMENT_SOURCE_KINDS.STANDALONE;
  assessmentId: string;
  pinnedRevisionId: string;
};
import type { PersonalPracticeSource } from "../personalization/examPrep.types";
import type { WorkbookAssessmentSource } from "../workbooks/workbook.types";
export type AssessmentSource =
  | ClassroomSource
  | WorkbookAssessmentSource
  | PersonalPracticeSource
  | CourseAssessmentSource
  | StandaloneAssessmentSource
  | StudyPackAssessmentSource;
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
