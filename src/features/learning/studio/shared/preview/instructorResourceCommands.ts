import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorPreviewStore } from "./useInstructorModel";
import type { InstructorContextValue } from "./InstructorPreviewContext";
export function instructorResourceCommands(
  store: InstructorPreviewStore,
): Pick<InstructorContextValue, "applySession"> {
  return {
    applySession: async (command, generation) => {
      try {
        const [{ applySessionCommand }, { handInDueAttempts }] = await Promise.all([
          import("@/entities/instructor/sessions/assessmentSession.preview"),
          import("@/entities/learning/assessment/assessmentHandIn.preview"),
        ]);
        return store.run(command, generation, (model, input, actor) =>
          applySessionCommand(model, input, actor, handInDueAttempts),
        );
      } catch {
        return { ok: false, error: INSTRUCTOR_ERRORS.FAILURE };
      }
    },
  };
}
