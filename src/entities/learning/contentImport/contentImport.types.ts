import type { QuestionPayload } from "../assessment/question.types";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { IMPORT_FORMATS, IMPORT_ERRORS } from "./contentImport.constants";
export type ImportFormat = (typeof IMPORT_FORMATS)[keyof typeof IMPORT_FORMATS];
export type ImportError = (typeof IMPORT_ERRORS)[keyof typeof IMPORT_ERRORS];
export type ImportIssue = { code: ImportError; location: string };
export type ImportRawRow = {
  raw: Record<string, unknown>;
  groupPassage?: string;
  location: string;
  tableAnswers: string[][];
  issues: ImportIssue[];
};
export type ImportRepair = {
  json?: string;
  points?: string;
  topic?: string;
  subject?: string;
  answer?: string[];
};
export type ImportAnswerOrigin = "inline" | "answer" | "acceptedAnswers" | "answerKey" | "reviewed";
export type ImportCandidate = {
  id: string;
  order: number;
  localId: string;
  location: string;
  raw: Record<string, unknown>;
  payload: QuestionPayload | null;
  issues: ImportIssue[];
  answerSources: { origin: ImportAnswerOrigin; values: string[] }[];
};
export type ImportDraft = { rows: ImportCandidate[]; issues: ImportIssue[]; bytes: number };
export type ImportInput = { source: string; format: ImportFormat; repairs: Record<string, ImportRepair> };
export type ImportCommand = ImportInput & {
  bankId: string;
  expectedBankRevision: number;
  requestId: string;
  selectedIds: string[];
  confirmed: boolean;
};
export type ImportReceipt = {
  id: string;
  requestId: string;
  actorId: string;
  bankId: string;
  signature: string;
  questionIds: string[];
  bytes: number;
  at: string;
};
export type ImportResult =
  { ok: true; model: InstructorModel; receipt: ImportReceipt } | { ok: false; error: ImportError };
