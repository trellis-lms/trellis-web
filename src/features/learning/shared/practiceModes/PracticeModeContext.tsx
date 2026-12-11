"use client";
import { createContext, useContext } from "react";
import type { PrepSource } from "@/entities/learning/personalization/examPrep.types";
import type {
  PracticeMode,
  PracticeModeCommand,
  PracticeModeOutcome,
  PracticeGamePreferences,
  PracticeMilestone,
} from "@/entities/learning/practiceModes/practiceMode.types";
import type { AssessmentRuntimeValue } from "../assessment/AssessmentRuntimeContext";
export type PracticeModeWorkspace = {
  generation: string;
  available: boolean;
  preferences: PracticeGamePreferences;
  sources: { key: string; title: string; source: PrepSource }[];
  count: (source: PrepSource, mode: PracticeMode) => number;
  runs: {
    id: string;
    title: string;
    mode: PracticeMode;
    at: string;
    attempts: { id: string; submitted: boolean; milestones: PracticeMilestone["kind"][] }[];
  }[];
  awards: PracticeMilestone[];
  run: (command: PracticeModeCommand, generation: string) => Promise<PracticeModeOutcome>;
  runtime: AssessmentRuntimeValue;
  now: () => string;
};
export const PracticeModeContext = createContext<PracticeModeWorkspace | null>(null);
export function usePracticeModes() {
  const value = useContext(PracticeModeContext);
  if (!value) throw new Error("Practice modes require the shared workspace");
  return value;
}
export function useOptionalPracticeModes() {
  return useContext(PracticeModeContext);
}
