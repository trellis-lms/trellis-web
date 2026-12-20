"use client";
import {
  attemptClockNow,
  readAttemptStart,
  writeAttemptStart,
} from "@/features/learning/shared/assessment/attemptClock";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentRuntimeValue } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import type { IntegrityEvent, RuntimeActor } from "@/entities/learning/assessment/assessmentRuntime.types";
import { learnerDeliveries } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import { currentClientLabel } from "@/shared/lib/clientLabel";
import { RUNTIME_ACTIONS, RUNTIME_ERRORS } from "@/entities/learning/assessment/assessmentRuntime.constants";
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
      const realNow = Date.now();
      const base = getActor();
      // The attempt clock: the class clock plus the real time since this attempt began.
      const now = "attemptId" in command ? attemptClockNow(command.attemptId, base.now, realNow) : base.now;
      // The browser is the one who knows its own label; the real backend reads it from the request.
      const actor = { ...base, now, client: currentClientLabel() };
      const model = store.getModel();
      const runnable =
        command.kind === RUNTIME_ACTIONS.RECORD_LEAVE
          ? { ...command, event: onAttemptClock(command.event, now, model, command.attemptId) }
          : command;
      const result = applyAssessmentRuntime(model, runnable, actor);
      if (!result.ok) return result;
      // A new attempt starts a new clock: after a sample reset an attempt id comes back, and its old
      // start must not carry over. A resumed attempt keeps the start it has.
      const created = !model.assessmentAttempts.some((a) => a.id === result.attemptId);
      if (
        command.kind === RUNTIME_ACTIONS.START &&
        (created || readAttemptStart(result.attemptId) === undefined)
      )
        writeAttemptStart(result.attemptId, realNow);
      store.commit(result.model);
      return {
        ok: true,
        attemptId: result.attemptId,
        ...(result.receipt ? { receipt: result.receipt } : {}),
      };
    },
  };
}

/** The hook measures real instants; the stored leave sits on the attempt clock, never before the start. */
function onAttemptClock(
  event: IntegrityEvent,
  now: string,
  model: InstructorModel,
  attemptId: string,
): IntegrityEvent {
  const gap = Date.parse(event.returnedAt) - Date.parse(event.leftAt);
  const startedAt = model.assessmentAttempts.find((a) => a.id === attemptId)?.startedAt;
  const left = Math.max(Date.parse(now) - gap, startedAt ? Date.parse(startedAt) : -Infinity);
  return { ...event, leftAt: new Date(left).toISOString(), returnedAt: now };
}
