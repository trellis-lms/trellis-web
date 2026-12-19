import type {
  PracticeGamePreferences,
  PracticeMilestone,
} from "@/entities/learning/practiceModes/practiceMode.types";
import type { FeedbackTemplate } from "@/entities/learning/revisions/revision.types";
import type {
  StudyPack,
  PackShare,
  SavedPack,
  PackClaimReceipt,
} from "@/entities/learning/studyPacks/studyPack.types";
import type { ImportReceipt } from "@/entities/learning/contentImport/contentImport.types";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { AssessmentSession, SessionError } from "../sessions/assessmentSession.types";
import type { IntegrationError, ToolLink } from "../integrations/integration.types";
import type { LearningDocument, LessonWithdrawal } from "../materials/material.types";
import type { ReviewAttempt } from "../assessmentReview/assessmentReview.types";
import type {
  ManagedLearner,
  SuspendedLearner,
  InstructorActivity,
  ManagementError,
} from "../learners/learnerManagement.types";
import type { GradingSubmission, GradingRubric, GradingError } from "../grading/grading.types";
import type { TeachingCohort, CourseAssignment, TeachingError } from "../groups/teachingGroups.types";
import type { AuthoredQuestion, QuestionAuthoringError } from "../questions/questionAuthoring.types";
import type { OwnedQuestionBank } from "../questions/questionBank.types";
import type { CourseVersioning, VersionError } from "../courses/courseVersion.types";
import type { Dataset } from "@/entities/adminContent/adminContent.types";
import type {
  StudioCourse,
  StudioCourseRow,
  StudioLessonDraft,
} from "@/entities/learning/studio/studio.types";
import type {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "./instructor.constants";
export type InstructorPersona = (typeof INSTRUCTOR_PERSONAS)[keyof typeof INSTRUCTOR_PERSONAS];
export type InstructorCapability = (typeof INSTRUCTOR_CAPABILITIES)[keyof typeof INSTRUCTOR_CAPABILITIES];
export type InstructorError =
  | (typeof INSTRUCTOR_ERRORS)[keyof typeof INSTRUCTOR_ERRORS]
  | VersionError
  | QuestionAuthoringError
  | TeachingError
  | GradingError
  | ManagementError
  | IntegrationError
  | SessionError;
export type InstructorOutcome = (typeof INSTRUCTOR_OUTCOMES)[keyof typeof INSTRUCTOR_OUTCOMES];
export type InstructorScope = (typeof INSTRUCTOR_SCOPES)[keyof typeof INSTRUCTOR_SCOPES];
export type InstructorCourse = {
  scope: InstructorScope;
  sourceReference: { datasetId: Dataset["id"]; version: number } | null;
  course: StudioCourse;
  row: StudioCourseRow;
  versioning: CourseVersioning;
  revision: number;
  lessonRevisions: Record<string, number>;
  lessons: StudioLessonDraft[];
};
import type { QuestionFamily } from "../questions/questionFamily.types";
import type { Workbook } from "@/entities/learning/workbooks/workbook.types";
export type InstructorModel = {
  practiceGamePreferences: Record<string, PracticeGamePreferences>;
  practiceMilestones: PracticeMilestone[];
  feedbackTemplates: FeedbackTemplate[];
  workbooks: Workbook[];
  questionFamilies: QuestionFamily[];
  contentNamespace: string;
  studyPacks: StudyPack[];
  packShares: PackShare[];
  savedPacks: SavedPack[];
  packClaims: PackClaimReceipt[];
  contentImports: ImportReceipt[];
  standaloneAssessments: StandaloneAssessment[];
  standaloneSequence: number;
  questionBanks: OwnedQuestionBank[];
  groupSequence: number;
  assessmentSessions: AssessmentSession[];
  sessionSequence: number;
  revokedAuthoringAssets: string[];
  importedPackages: string[];
  toolLinks: ToolLink[];
  learningDocuments: LearningDocument[];
  withdrawals: LessonWithdrawal[];
  assessmentAttempts: ReviewAttempt[];
  managedLearners: ManagedLearner[];
  suspendedLearners: SuspendedLearner[];
  activity: InstructorActivity[];
  activitySequence: number;
  courses: InstructorCourse[];
  questionBank: AuthoredQuestion[];
  questionSequence: number;
  teachingCohorts: TeachingCohort[];
  courseAssignments: CourseAssignment[];
  assignmentSequence: number;
  gradingSubmissions: GradingSubmission[];
  gradingRubrics: GradingRubric[];
  gradeSequence: number;
};
export type LessonEdit = Omit<StudioLessonDraft, "durationMinutes"> & { duration: string };
export type SaveInstructorLesson = {
  courseSlug: string;
  expectedRevision: number;
  draftId: string;
  lesson: LessonEdit;
};
export type InstructorActor = {
  persona: InstructorPersona;
  outcome: InstructorOutcome;
  userId?: string;
  displayName?: string;
  now?: string;
};
/** Who the sample data belongs to: the signed-in account, so every owner-only rule passes. */
export type SampleOwner = { id: string; name: string };
export type InstructorResult = { ok: true; model: InstructorModel } | { ok: false; error: InstructorError };
