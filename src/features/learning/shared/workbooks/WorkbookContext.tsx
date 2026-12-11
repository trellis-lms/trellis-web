"use client";
import { createContext, useContext } from "react";
import type {
  Workbook,
  WorkbookCommand,
  WorkbookOutcome,
  WorkbookView,
} from "@/entities/learning/workbooks/workbook.types";
import type {
  RevisionCommand,
  RevisionOutcome,
  FeedbackTemplate,
} from "@/entities/learning/revisions/revision.types";
import type { LearnerRevisionView } from "@/entities/learning/revisions/revision.views";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { RichAsset } from "@/ui/editor/richText.types";
import type { AssessmentRuntimeValue } from "../assessment/AssessmentRuntimeContext";
export type WorkbookContextValue = {
  generation: (area: ContentArea) => string;
  owned: (area: ContentArea) => Workbook[];
  view: (id: string, revisionId: string, area: ContentArea) => WorkbookView | undefined;
  assets: (area: ContentArea) => RichAsset[];
  run: (command: WorkbookCommand, generation: string, area: ContentArea) => Promise<WorkbookOutcome>;
  revisions: LearnerRevisionView[];
  revisionsReady: boolean;
  revisionError: boolean;
  revise: (command: RevisionCommand, generation: string, area: ContentArea) => Promise<RevisionOutcome>;
  templates: FeedbackTemplate[];
  now: () => string;
  runtime: (area: ContentArea) => AssessmentRuntimeValue;
};
export const WorkbookContext = createContext<WorkbookContextValue | null>(null);
export function useWorkbooks() {
  const value = useContext(WorkbookContext);
  if (!value) throw new Error("Workbooks require the shared workspace");
  return value;
}
