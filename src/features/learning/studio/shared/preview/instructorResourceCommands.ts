import { canReadSession } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { createInstructorCourse } from "@/entities/instructor/courses/courseCreation.preview";
import type { InstructorPreviewStore } from "./useInstructorModel";
import type { InstructorContextValue } from "./InstructorPreviewContext";
import { applyIntegrationCommand } from "@/entities/instructor/integrations/integration.preview";
import { applyMaterialCommand } from "@/entities/instructor/materials/material.preview";
import { applyAssessmentSettings } from "@/entities/instructor/assessmentReview/assessmentReview.preview";
import { applyLearnerCommand } from "@/entities/instructor/learners/learnerManagement.preview";
import { authoringAssetId } from "@/entities/instructor/courses/authoringDocument.preview";
import { instructorCanReadCourse } from "@/entities/instructor/model/instructor.preview";
export function instructorResourceCommands(
  store: InstructorPreviewStore,
  workbookNow?: () => string,
): Pick<
  InstructorContextValue,
  | "setSessionInProgress"
  | "applySession"
  | "createCourse"
  | "applyIntegration"
  | "applyMaterial"
  | "applyAssessment"
  | "applyLearner"
  | "setAuthoringAssetsAvailable"
> {
  return {
    setSessionInProgress: (active) => {
      const model = store.getModel();
      store.commit({
        ...model,
        assessmentSessions: model.assessmentSessions.map((s) =>
          canReadSession(model, store.getActor().persona, s, store.getActor().userId)
            ? {
                ...s,
                revision: s.revision + 1,
                participants: s.participants.map((p) => (p.attemptId ? p : { ...p, started: active })),
              }
            : s,
        ),
      });
      store.invalidate();
    },
    applySession: async (command, generation) => {
      try {
        const { applySessionCommand } =
          await import("@/entities/instructor/sessions/assessmentSession.preview");
        const source =
          command.kind === "sessionCreated"
            ? command.source
            : store.getModel().assessmentSessions.find((s) => s.id === command.sessionId)?.source;
        const actor =
          source?.kind === "workbook" && workbookNow
            ? { ...store.getActor(), now: workbookNow() }
            : store.getActor();
        return store.run(command, generation, applySessionCommand, actor);
      } catch {
        return { ok: false, error: INSTRUCTOR_ERRORS.FAILURE };
      }
    },
    createCourse: (command, generation) => store.run(command, generation, createInstructorCourse),
    applyIntegration: (command, generation) => store.run(command, generation, applyIntegrationCommand),
    applyMaterial: (command, generation) => store.run(command, generation, applyMaterialCommand),
    applyAssessment: (command, generation) => store.run(command, generation, applyAssessmentSettings),
    applyLearner: (command, generation) => store.run(command, generation, applyLearnerCommand),
    setAuthoringAssetsAvailable: (available) => {
      const current = store.getModel();
      const ids = current.courses
        .filter((item) => instructorCanReadCourse(store.getActor().persona, item))
        .map((item) => authoringAssetId(item.course.slug));
      store.commit({
        ...current,
        revokedAuthoringAssets: available
          ? current.revokedAuthoringAssets.filter((id) => !ids.includes(id))
          : Array.from(new Set([...current.revokedAuthoringAssets, ...ids])),
      });
      store.invalidate();
    },
  };
}
