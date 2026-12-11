import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { PackActor, PackItem, PackSources } from "../studyPacks/studyPack.types";
import type {
  PREP_ACTIONS,
  PREP_ERRORS,
  PREP_TASK_KINDS,
  PREP_TASK_STATES,
  PREP_PURPOSES,
  PRACTICE_CONFIDENCE,
  MISTAKE_STATES,
} from "./examPrep.constants";
export type PracticeConfidence = (typeof PRACTICE_CONFIDENCE)[keyof typeof PRACTICE_CONFIDENCE];
export type PrepError = (typeof PREP_ERRORS)[keyof typeof PREP_ERRORS];
export type PrepSource =
  { kind: "bank"; bankId: string } | { kind: "pack"; packId: string; revisionId: string; shareId?: string };
export type PrepItem = Exclude<PackItem, { kind: "workbook" }>;
export type PrepGoalDraft = {
  subject: string;
  examLocal: string;
  timezone: string;
  source: PrepSource;
  dailyMinutes: number;
  minutesPerItem: number;
  reservePercent: number;
  format: string;
  targetPercent: number | null;
  mock: { count: number; duration: number; seed: string; topics: string[]; groups: string[] } | null;
};
export type ExamGoal = PrepGoalDraft & {
  id: string;
  ownerId: string;
  revision: number;
  examAt: string;
  createdAt: string;
  archived: boolean;
  items: PrepItem[];
  planRevision: number;
  unscheduledNew: string[];
  unscheduledReview: string[];
  mockSessionIds: string[];
};
export type PrepTask = {
  id: string;
  ownerId: string;
  goalId: string;
  revision: number;
  date: string | null;
  kind: (typeof PREP_TASK_KINDS)[keyof typeof PREP_TASK_KINDS];
  state: (typeof PREP_TASK_STATES)[keyof typeof PREP_TASK_STATES];
  itemKeys: string[];
  completed: { key: string; method: "manual" | "submitted"; attemptId?: string }[];
  estimatedMinutes: number;
  activeSeconds: number;
  activeSince: string | null;
  completedAt: string | null;
  sessionId: string | null;
};
export type PrepQuotas = {
  due: number;
  wrong: number;
  uncertain: number;
  diagnostic: number;
  delayed: number;
};
export type MistakeNote = {
  ownerId: string;
  revisionId: string;
  revision: number;
  note: string;
  tags: string[];
  state: Exclude<(typeof MISTAKE_STATES)[keyof typeof MISTAKE_STATES], "recovered">;
};
export type PrepReceipt = {
  itemId?: string;
  id: string;
  ownerId: string;
  signature: string;
  goalId?: string;
  taskId?: string;
  sessionId?: string;
};
export type PrepActor = PackActor & { personalization: boolean };
export type PrepModels = { learning: LearnerPreviewModel; content: InstructorModel };
export type PrepInput = { actor: PrepActor; sources: PackSources };
export type PrepOutcome =
  | { ok: true; goalId?: string; taskId?: string; sessionId?: string; duplicate?: boolean }
  | { ok: false; error: PrepError; availableCount?: number };
export type PrepResult = { models: PrepModels; outcome: PrepOutcome };
export type PersonalPracticeSource = {
  kind: "personalPractice";
  assessmentId: string;
  ownerId: string;
  origin: PrepSource;
  goalId?: string;
  questionRevisionIds: readonly string[];
  pointUnits: Readonly<Record<string, number>>;
  purpose: (typeof PREP_PURPOSES)[keyof typeof PREP_PURPOSES];
  referenceRevisionId?: string;
};
export type PrepCommand = { commandId: string } & (
  | { kind: typeof PREP_ACTIONS.SAVE; goalId: string | null; expectedRevision: number; draft: PrepGoalDraft }
  | { kind: typeof PREP_ACTIONS.REPLAN; goalId: string; expectedRevision: number }
  | { kind: typeof PREP_ACTIONS.ARCHIVE; goalId: string; expectedRevision: number }
  | { kind: typeof PREP_ACTIONS.START; taskId: string; expectedRevision: number }
  | { kind: typeof PREP_ACTIONS.PAUSE; taskId: string; expectedRevision: number }
  | { kind: typeof PREP_ACTIONS.FINISH; taskId: string; expectedRevision: number }
  | {
      kind: typeof PREP_ACTIONS.CHECK;
      taskId: string;
      expectedRevision: number;
      itemKey: string;
      checked: boolean;
    }
  | {
      kind: typeof PREP_ACTIONS.MOCK;
      goalId: string;
      expectedRevision: number;
      config: NonNullable<PrepGoalDraft["mock"]>;
      allowSmaller: boolean;
    }
  | {
      kind: typeof PREP_ACTIONS.RETRY;
      goalId: string;
      revisionId: string;
      purpose: PersonalPracticeSource["purpose"];
      alternativeRevisionId?: string;
    }
  | {
      kind: typeof PREP_ACTIONS.NOTE;
      revisionId: string;
      expectedRevision: number;
      note: string;
      tags: string[];
      state: MistakeNote["state"];
    }
  | { kind: typeof PREP_ACTIONS.QUOTAS; value: PrepQuotas }
  | { kind: typeof PREP_ACTIONS.CLEAR; confirmed: boolean }
);
