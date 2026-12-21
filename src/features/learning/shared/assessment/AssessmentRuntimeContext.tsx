"use client";
import { createContext, useContext } from "react";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import type { RuntimeCommand, RuntimeOutcome } from "@/entities/learning/assessment/assessmentRuntime.types";
export type AssessmentRuntimeValue = {
  deliveries: LearnerDelivery[];
  generation: string;
  run: (command: RuntimeCommand, generation: string) => Promise<RuntimeOutcome>;
};
export const AssessmentRuntimeContext = createContext<AssessmentRuntimeValue | null>(null);
/** For screens that also render in the real-backend mode, where no sample workspace is mounted. */
export function useOptionalAssessmentRuntime() {
  return useContext(AssessmentRuntimeContext);
}
export function useAssessmentRuntime() {
  const value = useContext(AssessmentRuntimeContext);
  if (!value) throw new Error("Assessment runtime requires the unified workspace");
  return value;
}
