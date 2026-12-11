"use client";
import { createContext, useContext } from "react";
import type {
  ExamGoal,
  PrepActor,
  PrepQuotas,
  PrepCommand,
  PrepOutcome,
  PrepTask,
  PrepSource,
} from "@/entities/learning/personalization/examPrep.types";
import type {
  goalCoverage,
  prepRecommendations,
  questionEvidence,
} from "@/entities/learning/personalization/examPrep.evidence";
import type { prepCapacity } from "@/entities/learning/personalization/examPrep.scheduler";
import type { PracticeEntry } from "@/entities/learning/library/practiceLibrary.types";
import type { RecallAuthorCommand } from "@/entities/learning/library/recallAuthoring.types";
import type { RecallCommand, RecallResult } from "@/entities/learning/library/flashcard.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type {
  QuestionFamilyCommand,
  QuestionFamily,
} from "@/entities/instructor/questions/questionFamily.types";
import type { AssessmentRuntimeValue } from "../assessment/AssessmentRuntimeContext";
export type PrepSourceChoice = { key: string; title: string; source: PrepSource; count: number };
export type PrepItemView = { key: string; kind: string; title: string; body: string; available: boolean };
export type PrepMistake = {
  revisionId: string;
  prompt: string;
  explanation: string;
  info: ReturnType<typeof questionEvidence>;
  revision: number;
  note: string;
  tags: string[];
  state: "unresolved" | "reviewed" | "recovered";
  alternatives: { id: string; prompt: string }[];
};
export type PersonalPrepValue = {
  quotas: PrepQuotas;
  actor: PrepActor;
  generation: string;
  getNow: () => string;
  clockOverride: string | null;
  setClock: (value: string | null) => void;
  goals: ExamGoal[];
  tasks: PrepTask[];
  sourceChoices: PrepSourceChoice[];
  recalls: PracticeEntry[];
  runtime: AssessmentRuntimeValue;
  filters: (goal: ExamGoal) => { topics: string[]; groups: string[] };
  mockPreview: (
    goal: ExamGoal,
    config: NonNullable<ExamGoal["mock"]>,
  ) => { selectedCount: number; eligible: number; shortfall: number };
  capacity: (goal: ExamGoal) => ReturnType<typeof prepCapacity>;
  coverage: (goal: ExamGoal) => ReturnType<typeof goalCoverage>;
  recommendations: (goal: ExamGoal) => ReturnType<typeof prepRecommendations>;
  items: (goal: ExamGoal) => PrepItemView[];
  mistakes: (goal: ExamGoal) => PrepMistake[];
  run: (command: PrepCommand, generation: string) => Promise<PrepOutcome>;
  authorRecall: (command: RecallAuthorCommand, generation: string) => Promise<PrepOutcome>;
  reviewRecall: (command: RecallCommand, generation: string) => Promise<RecallResult>;
  families: (area: ContentArea) => QuestionFamily[];
  familyChoices: (bankId: string, area: ContentArea) => { id: string; prompt: string }[];
  saveFamily: (command: QuestionFamilyCommand, generation: string, area: ContentArea) => Promise<PrepOutcome>;
};
export const PersonalPrepContext = createContext<PersonalPrepValue | null>(null);
export function usePersonalPrep() {
  const value = useContext(PersonalPrepContext);
  if (!value) throw new Error("Personal preparation requires the unified workspace");
  return value;
}
