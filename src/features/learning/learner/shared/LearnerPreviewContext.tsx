"use client";
import type { RecallCommand, RecallResult } from "@/entities/learning/library/flashcard.types";
import { createContext, useContext } from "react";
import type {
  LearnerPreviewModel,
  LearnerPersona,
  LearnerAccess,
  LearnerOutcome,
} from "@/entities/learning/preview/learnerPreview.types";
import type { LibraryCommand, LibraryResult } from "@/entities/learning/library/practiceLibrary.types";
import type { ScreenState } from "@/ui/layout/PageShell";
export type LearnerPreviewContextValue = {
  model: LearnerPreviewModel;
  runReview: (command: RecallCommand, generation: number) => RecallResult;
  runLibrary: (command: LibraryCommand, generation: number) => LibraryResult;
  setSourcesAvailable: (available: boolean) => void;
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
  selectedLessons: Record<string, string>;
  selectLesson: (courseSlug: string, id: string) => void;
};
export const LearnerPreviewContext = createContext<LearnerPreviewContextValue | null>(null);
export function useLearnerPreview(): LearnerPreviewContextValue {
  const value = useContext(LearnerPreviewContext);
  if (!value) throw new Error("Learner preview requires its provider");
  return value;
}
