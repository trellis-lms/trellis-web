import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { createInstructorCourse } from "@/entities/instructor/courses/courseCreation.preview";
import type { InstructorPreviewStore } from "./useInstructorModel";
import type { InstructorContextValue } from "./InstructorPreviewContext";
import { applyIntegrationCommand } from "@/entities/instructor/integrations/integration.preview";
import { applyAssessmentSettings } from "@/entities/instructor/assessmentReview/assessmentReview.preview";
import { applyLearnerCommand } from "@/entities/instructor/learners/learnerManagement.preview";
export function instructorResourceCommands(
  store: InstructorPreviewStore,
  workbookNow?: () => string,
): Pick<
  InstructorContextValue,
  "applySession" | "createCourse" | "applyIntegration" | "applyAssessment" | "applyLearner"
> {
  return {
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
    applyAssessment: (command, generation) => store.run(command, generation, applyAssessmentSettings),
    applyLearner: (command, generation) => store.run(command, generation, applyLearnerCommand),
  };
}
