"use client";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentRuntimeValue } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import type { RuntimeActor } from "@/entities/learning/assessment/assessmentRuntime.types";
import { learnerDeliveries } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import { RUNTIME_ERRORS } from "@/entities/learning/assessment/assessmentRuntime.constants";
/** The part of a store the runtime needs, so a page with its own store can run a paper too. */
export type AssessmentRuntimeStore = {
  model: InstructorModel;
  getModel: () => InstructorModel;
  commit: (next: InstructorModel) => void;
};
export function useConnectedAssessmentWorkspace(
  store: InstructorPreviewStore,
  getActor: () => RuntimeActor,
  getLearnerGeneration: () => number,
): AssessmentRuntimeValue {
  return assessmentRuntimeWorkspace(
    store,
    getActor,
    () => `${store.getGeneration()}:${getLearnerGeneration()}`,
  );
}
export function assessmentRuntimeWorkspace(
  store: AssessmentRuntimeStore,
  getActor: () => RuntimeActor,
  getGeneration: () => string,
): AssessmentRuntimeValue {
  return {
    deliveries: learnerDeliveries(store.model, getActor()),
    generation: getGeneration(),
    run: async (command, generation) => {
      const { applyAssessmentRuntime } =
        await import("@/entities/learning/assessment/assessmentRuntime.preview");
      if (generation !== getGeneration()) return { ok: false, error: RUNTIME_ERRORS.CONFLICT };
      const actor = getActor();
      const result = applyAssessmentRuntime(store.getModel(), command, actor);
      if (!result.ok) return result;
      store.commit(result.model);
      return {
        ok: true,
        attemptId: result.attemptId,
        ...(result.receipt ? { receipt: result.receipt } : {}),
      };
    },
  };
}
