"use client";
import type { RecallCommand, RecallResult } from "@/entities/learning/library/flashcard.types";
import { createContext, useContext } from "react";
import type {
  LearnerPreviewModel,
  LearnerPersona,
  LearnerAccess,
  LearnerOutcome,
} from "@/entities/learning/preview/learnerPreview.types";
import type { ScreenState } from "@/ui/layout/PageShell";
export type LearnerPreviewContextValue = {
  getNow: () => string;
  clockOverride: string | null;
  setClock: (value: string | null) => void;
  getClockGeneration: () => number;
  getModel: () => LearnerPreviewModel;
  getPersona: () => LearnerPersona;
  getAccess: () => LearnerAccess;
  getGeneration: () => number;
  model: LearnerPreviewModel;
  runReview: (command: RecallCommand, generation: number) => RecallResult;
  persona: LearnerPersona;
  setPersona: (value: LearnerPersona) => void;
  access: LearnerAccess;
  setAccess: (value: LearnerAccess) => void;
  outcome: LearnerOutcome;
  setOutcome: (value: LearnerOutcome) => void;
  screen: ScreenState;
  setScreen: (value: ScreenState) => void;
  generation: number;
  reset: () => void;
};
export const LearnerPreviewContext = createContext<LearnerPreviewContextValue | null>(null);
export function useLearnerPreview(): LearnerPreviewContextValue {
  const value = useContext(LearnerPreviewContext);
  if (!value) throw new Error("Learner preview requires its provider");
  return value;
}
