"use client";
import type { SessionCommand } from "@/entities/instructor/sessions/assessmentSession.types";
import type { RichDocument } from "@/ui/editor/richText.types";
import type { AssessmentSettingsCommand } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import type { IntegrationCommand } from "@/entities/instructor/integrations/integration.types";
import type { MaterialCommand } from "@/entities/instructor/materials/material.types";
import type { LearnerCommand } from "@/entities/instructor/learners/learnerManagement.types";

import { createContext, useContext } from "react";
import type {
  InstructorCourse,
  InstructorModel,
  InstructorOutcome,
  InstructorPersona,
  InstructorResult,
  LessonEdit,
  SaveInstructorLesson,
} from "@/entities/instructor/model/instructor.types";
import type {
  GradingDraft,
  GradingCommand,
  GradingResult,
  GradingSubmission,
} from "@/entities/instructor/grading/grading.types";
import type {
  AssignmentInput,
  PersonalClassCommand,
  TeachingCommand,
  TeachingResult,
} from "@/entities/instructor/groups/teachingGroups.types";
import type {
  AuthoredQuestion,
  AuthoredRevision,
  QuestionCommand,
  QuestionFormDraft,
  QuestionResult,
} from "@/entities/instructor/questions/questionAuthoring.types";
import type { LessonRules, VersionCommand } from "@/entities/instructor/courses/courseVersion.types";
import type { StudioLessonDraft } from "@/entities/learning/studio/studio.types";
import type { ScreenState } from "@/ui/layout/PageShell";
import type { CreateInstructorCourse } from "@/entities/instructor/courses/courseCreation.preview";
import type { TEACHING_CONTEXTS } from "@/entities/instructor/model/instructor.constants";
import type { DefinitionCommand } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { ContentArea, BankCommand } from "@/entities/instructor/questions/questionBank.types";
import type { InstructorActor } from "@/entities/instructor/model/instructor.types";
import type { CreateQuestionBank } from "@/entities/instructor/questions/questionBank.types";
type RulesDraft = { value: LessonRules; expectedRevision: number };
type LessonDraft = { value: LessonEdit; expectedRevision: number };
import type { ImportCommand, ImportResult } from "@/entities/learning/contentImport/contentImport.types";
export type InstructorContextValue = {
  contentGeneration: (area: ContentArea) => string;
  importContent: (command: ImportCommand, generation: string, area: ContentArea) => Promise<ImportResult>;
  publishDefinition: (command: DefinitionCommand, generation: number) => InstructorResult;
  userId: string;
  classNow: string;
  setClassNow: (value: string) => void;
  selectedBanks: Record<ContentArea, string>;
  selectQuestionBank: (bankId: string, area?: ContentArea) => void;
  contentActor: (area?: ContentArea) => InstructorActor;
  applyBank: (command: BankCommand, generation: number, area?: ContentArea) => InstructorResult;
  createQuestionBank: (
    command: CreateQuestionBank,
    generation: number,
    area?: ContentArea,
  ) => InstructorResult;
  learnerIdentity: { id: string; name: string };
  joinPersonalClass: (code: string) => InstructorResult;
  applyPersonalClass: (command: PersonalClassCommand, generation: number) => InstructorResult;
  context: (typeof TEACHING_CONTEXTS)[keyof typeof TEACHING_CONTEXTS];
  setContext: (value: (typeof TEACHING_CONTEXTS)[keyof typeof TEACHING_CONTEXTS]) => void;
  setSessionInProgress: (active: boolean) => void;
  applySession: (command: SessionCommand, generation: number) => Promise<InstructorResult>;
  createCourse: (command: CreateInstructorCourse, generation: number) => InstructorResult;
  courseDocumentDraft: (record: InstructorCourse) => { value: RichDocument; expectedRevision: number };
  updateCourseDocument: (record: InstructorCourse, value: RichDocument) => void;
  reviewCourseDocument: (record: InstructorCourse) => void;
  applyCourseDocument: (
    command: { courseSlug: string; draftId: string; expectedRevision: number; document: RichDocument },
    generation: number,
  ) => InstructorResult;
  setAuthoringAssetsAvailable: (available: boolean) => void;
  applyIntegration: (command: IntegrationCommand, generation: number) => InstructorResult;
  applyMaterial: (command: MaterialCommand, generation: number) => InstructorResult;
  applyAssessment: (command: AssessmentSettingsCommand, generation: number) => InstructorResult;
  applyLearner: (command: LearnerCommand, generation: number) => InstructorResult;
  model: InstructorModel;
  persona: InstructorPersona;
  setPersona: (value: InstructorPersona) => void;
  screen: ScreenState;
  setScreen: (value: ScreenState) => void;
  outcome: InstructorOutcome;
  setOutcome: (value: InstructorOutcome) => void;
  reset: () => void;
  generation: number;
  canRead: (record: InstructorCourse) => boolean;
  canEdit: boolean;
  selectedLesson: (record: InstructorCourse) => string | undefined;
  selectLesson: (record: InstructorCourse, id: string) => void;
  draftFor: (record: InstructorCourse, lesson: StudioLessonDraft) => LessonDraft;
  updateDraft: (record: InstructorCourse, lesson: StudioLessonDraft, value: LessonEdit) => void;
  reviewDraft: (record: InstructorCourse, lesson: StudioLessonDraft) => void;
  selectedVersion: (record: InstructorCourse) => string;
  selectVersion: (record: InstructorCourse, id: string) => void;
  rulesDraftFor: (record: InstructorCourse, lessonId: string) => RulesDraft;
  updateRulesDraft: (record: InstructorCourse, lessonId: string, value: LessonRules) => void;
  reviewRulesDraft: (record: InstructorCourse, lessonId: string) => void;
  hasUnsaved: (record: InstructorCourse) => boolean;
  applyVersion: (command: VersionCommand, generation: number) => InstructorResult;
  questionDraft: (question: AuthoredQuestion, revision: AuthoredRevision) => QuestionFormDraft;
  newQuestionDraft: (course?: InstructorCourse, area?: ContentArea) => QuestionFormDraft;
  updateQuestionDraft: (key: string, value: QuestionFormDraft, area?: ContentArea) => void;
  reviewQuestionDraft: (key: string, expectedRevision: number) => void;
  selectedQuestionRevision: (question: AuthoredQuestion) => string;
  selectQuestionRevision: (question: AuthoredQuestion, id: string) => void;
  applyQuestion: (command: QuestionCommand, generation: number, area?: ContentArea) => QuestionResult;
  assignmentDrafts: Record<string, AssignmentInput>;
  updateAssignmentDraft: (key: string, input: AssignmentInput) => void;
  applyTeaching: (command: TeachingCommand, generation: number) => TeachingResult;
  membershipChanged: () => void;
  notificationFailed: boolean;
  setNotificationFailed: (value: boolean) => void;
  gradingDraftFor: (submission: GradingSubmission) => GradingDraft;
  updateGradingDraft: (submissionId: string, draft: GradingDraft) => void;
  savedGradingFeedback: Record<string, string>;
  saveGradingFeedback: (submissionId: string) => void;
  applyGrading: (command: GradingCommand, generation: number) => GradingResult;
  reviewGradingDraft: (submissionId: string) => void;
  simulateConcurrentGrade: (submissionId: string) => void;
  revokeGradingDelegations: () => void;
  save: (command: SaveInstructorLesson, generation: number) => InstructorResult;
};
export const InstructorContext = createContext<InstructorContextValue | null>(null);
export function useOptionalInstructorPreview(): InstructorContextValue | null {
  return useContext(InstructorContext);
}
export function useInstructorPreview(): InstructorContextValue {
  const context = useOptionalInstructorPreview();
  if (!context) {
    throw new Error("Instructor preview requires its provider");
  }
  return context;
}
