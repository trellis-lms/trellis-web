"use client";
import type { PackSources } from "@/entities/learning/studyPacks/studyPack.types";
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
  workbookNow?: () => string,
  sources?: () => PackSources,
): AssessmentRuntimeValue {
  return assessmentRuntimeWorkspace(
    store,
    getActor,
    () => `${store.getGeneration()}:${getLearnerGeneration()}`,
    prepare,
    workbookNow,
    sources,
  );
}
export function assessmentRuntimeWorkspace(
  store: InstructorPreviewStore,
  getActor: () => RuntimeActor,
  getGeneration: () => string,
  prepare: (model: InstructorModel) => InstructorModel = (model) => model,
  workbookNow?: () => string,
  sources?: () => PackSources,
): AssessmentRuntimeValue {
  return {
    deliveries: learnerDeliveries(prepare(store.model), getActor(), workbookNow?.(), sources?.()),
    generation: getGeneration(),
    run: async (command, generation) => {
      const { applyAssessmentRuntime } =
        await import("@/entities/learning/assessment/assessmentRuntime.preview");
      if (generation !== getGeneration()) return { ok: false, error: RUNTIME_ERRORS.CONFLICT };
      const model = prepare(store.getModel());
      const actor =
        ["workbook", "classroom"].includes(
          model.assessmentSessions.find((s) => s.id === command.sessionId)?.source.kind ?? "",
        ) && workbookNow
          ? { ...getActor(), now: workbookNow() }
          : getActor();
      const result = applyAssessmentRuntime(model, command, actor);
      if (!result.ok) return result;
      store.commit(releasePracticeResult(result.model, command.sessionId, actor));
      return {
        ok: true,
        attemptId: result.attemptId,
        ...(result.receipt ? { receipt: result.receipt } : {}),
      };
    },
  };
}
