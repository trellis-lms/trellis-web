import { INSTRUCTOR_PERSONAS as P } from "@/entities/instructor/model/instructor.constants";
import type { InstructorActor, InstructorPersona } from "@/entities/instructor/model/instructor.types";
export const EXAMPLE_TEACHING_ACTORS = {
  [P.INSTRUCTOR]: { id: "1006", name: "Noor Ali" },
  [P.UNRELATED]: { id: "1003", name: "Lin Wei" },
  [P.GRADER]: { id: "delegated-grader", name: "Delegated reviewer" },
  [P.ASSISTANT]: { id: "teaching-assistant", name: "Teaching assistant" },
  [P.READER]: { id: "institution-reader", name: "Institution reader" },
  [P.REVIEWER]: { id: "document-reviewer", name: "Document reviewer" },
  [P.NONE]: { id: "unassigned", name: "Unassigned" },
} as const;
export function teachingActor(
  persona: InstructorPersona,
  user: { id: string; displayName: string } | undefined,
  now: string,
  outcome: InstructorActor["outcome"],
): InstructorActor {
  const identity =
    persona === P.PERSONAL
      ? user && { id: user.id, name: user.displayName }
      : EXAMPLE_TEACHING_ACTORS[persona];
  return { persona, userId: identity?.id, displayName: identity?.name, now, outcome };
}
