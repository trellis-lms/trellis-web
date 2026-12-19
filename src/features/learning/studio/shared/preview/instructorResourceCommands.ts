import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorPreviewStore } from "./useInstructorModel";
import type { InstructorContextValue } from "./InstructorPreviewContext";
import { applyLearnerCommand } from "@/entities/instructor/learners/learnerManagement.preview";
export function instructorResourceCommands(
  store: InstructorPreviewStore,
): Pick<InstructorContextValue, "applySession" | "applyLearner"> {
  return {
    applySession: async (command, generation) => {
      try {
        const { applySessionCommand } =
          await import("@/entities/instructor/sessions/assessmentSession.preview");
        return store.run(command, generation, applySessionCommand);
      } catch {
        return { ok: false, error: INSTRUCTOR_ERRORS.FAILURE };
      }
    },
    applyLearner: (command, generation) => store.run(command, generation, applyLearnerCommand),
  };
}
