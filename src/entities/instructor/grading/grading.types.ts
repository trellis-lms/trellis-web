import type {
  FeedbackTask,
  RevisionInfo,
  RevisionRequest,
  TaskEvent,
} from "@/entities/learning/revisions/revision.types";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { InstructorModel, InstructorError, InstructorPersona } from "../model/instructor.types";
import type { GRADING_ACTIONS, GRADING_ERRORS, GRADING_DELEGATION_STATES } from "./grading.constants";
export type GradingError = (typeof GRADING_ERRORS)[keyof typeof GRADING_ERRORS];
export type GradingRubric = {
  id: string;
  number: number;
  questionRevisionId: string;
  criteria: { id: string; label: string; description: string; max: number }[];
};
export type GradeEntry = {
  id: string;
  actor: string;
  at: string;
  rubricId: string;
  scores: Record<string, number>;
  feedback: string;
  reason: string;
  tasks?: FeedbackTask[];
};
export type GradingSubmission = {
  id: string;
  revision: number;
  learnerUserId: string;
  learnerName: string;
  cohortId: string;
  source?: AssessmentSource;
  sessionId?: string;
  actorId?: string;
  courseSlug?: string;
  courseVersionId?: string;
  assessmentId: string;
  questionRevisionId: string;
  rubricId: string;
  submittedAt: string;
  response: string;
  attachments: { name: string; mimeType: string; sizeBytes: number }[];
  grades: GradeEntry[];
  revisionInfo?: RevisionInfo;
  revisionRequests?: RevisionRequest[];
  taskEvents?: TaskEvent[];
};
export type SubmissionDelegation = {
  id: string;
  persona: InstructorPersona;
  submissionIds: string[];
  courseSlug: string;
  from: string;
  until: string;
  state: (typeof GRADING_DELEGATION_STATES)[keyof typeof GRADING_DELEGATION_STATES];
  canGrade: boolean;
  canReadKey: boolean;
};
export type GradingDraft = {
  expectedRevision: number;
  scores: Record<string, string>;
  feedback: string;
  reason: string;
  tasks?: FeedbackTask[];
};
export type GradingCommand = {
  kind: typeof GRADING_ACTIONS.RECORD;
  submissionId: string;
  draft: GradingDraft;
  confirmed: boolean;
};
export type GradingResult = { ok: true; model: InstructorModel } | { ok: false; error: InstructorError };
