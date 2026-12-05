"use client";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { AssessmentRuntimeValue } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import type { RuntimeActor } from "@/entities/learning/assessment/assessmentRuntime.types";
import { learnerDeliveries } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import { releasePracticeResult } from "@/entities/learning/assessment/assessmentPractice.preview";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { RUNTIME_ERRORS } from "@/entities/learning/assessment/assessmentRuntime.constants";
export function useConnectedAssessmentWorkspace(
  store: InstructorPreviewStore,
  getActor: () => RuntimeActor,
  getLearnerGeneration: () => number,
  prepare: (model: InstructorModel) => InstructorModel = (model) => model,
): AssessmentRuntimeValue {
  return assessmentRuntimeWorkspace(
    store,
    getActor,
    () => `${store.getGeneration()}:${getLearnerGeneration()}`,
    prepare,
  );
}
export function assessmentRuntimeWorkspace(
  store: InstructorPreviewStore,
  getActor: () => RuntimeActor,
  getGeneration: () => string,
  prepare: (model: InstructorModel) => InstructorModel = (model) => model,
): AssessmentRuntimeValue {
  return {
    deliveries: learnerDeliveries(prepare(store.model), getActor()),
    generation: getGeneration(),
    run: async (command, generation) => {
      const { applyAssessmentRuntime } =
        await import("@/entities/learning/assessment/assessmentRuntime.preview");
      if (generation !== getGeneration()) return { ok: false, error: RUNTIME_ERRORS.CONFLICT };
      const result = applyAssessmentRuntime(prepare(store.getModel()), command, getActor());
      if (!result.ok) return result;
      store.commit(releasePracticeResult(result.model, command.sessionId, getActor()));
      return {
        ok: true,
        attemptId: result.attemptId,
        ...(result.receipt ? { receipt: result.receipt } : {}),
      };
    },
  };
}
