import type { InstructorModel, InstructorError } from "../model/instructor.types";
import type { QUESTION_ACTIONS, QUESTION_ERRORS, QUESTION_USE_KINDS } from "./questionAuthoring.constants";
export type QuestionAuthoringError = (typeof QUESTION_ERRORS)[keyof typeof QUESTION_ERRORS];
export type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
export type AuthoredRevision = {
  importSource?: { receiptId: string; localId: string; order: number; location: string; format: string };
  sealed: boolean;
  id: string;
  number: number;
  at: string;
  author: string;
  summary: string;
  payload: QuestionPayload;
};
export type AuthoredQuestion = {
  bankId?: string;
  id: string;
  courseSlug: string | null;
  revision: number;
  creationKey: string | null;
  revisions: AuthoredRevision[];
};
export type QuestionFormValue = Omit<QuestionPayload, "points" | "acceptedAnswers"> & {
  points: string;
  acceptedAnswersText: string;
  nextOptionNumber: number;
};
export type QuestionFormDraft = {
  bankId?: string;
  courseSlug: string | null;
  value: QuestionFormValue;
  expectedRevision: number;
  creationKey: string;
};
export type QuestionUse = {
  id: string;
  title: string;
  courseSlug?: string;
  kind: (typeof QUESTION_USE_KINDS)[keyof typeof QUESTION_USE_KINDS];
  revisionIds: string[];
  assessmentId?: string;
  versionNumber?: number;
};
export type QuestionCommand =
  | {
      kind: typeof QUESTION_ACTIONS.CREATE;
      bankId?: string;
      courseSlug: string | null;
      creationKey: string;
      value: QuestionFormValue;
    }
  | {
      kind: typeof QUESTION_ACTIONS.SAVE;
      questionId: string;
      revisionId: string;
      expectedRevision: number;
      value: QuestionFormValue;
    }
  | {
      kind: typeof QUESTION_ACTIONS.REVISE;
      questionId: string;
      sourceRevisionId: string;
      expectedRevision: number;
      summary: string;
      confirmed: boolean;
    }
  | {
      kind: typeof QUESTION_ACTIONS.PIN;
      courseSlug: string;
      draftId: string;
      assessmentId: string;
      expectedRevision: number;
      fromRevisionId: string;
      toRevisionId: string;
      confirmed: boolean;
    }
  | (QuestionSelectionFields & { kind: typeof QUESTION_ACTIONS.ADD })
  | (QuestionSelectionFields & { kind: typeof QUESTION_ACTIONS.REMOVE });
type QuestionSelectionFields = {
  courseSlug: string;
  draftId: string;
  assessmentId: string;
  expectedRevision: number;
  revisionId: string;
  confirmed: boolean;
};
export type QuestionResult =
  | { ok: true; model: InstructorModel; questionId: string; revisionId: string }
  | { ok: false; error: InstructorError };
