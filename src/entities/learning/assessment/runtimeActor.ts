import { INSTRUCTOR_PERSONAS as P } from "@/entities/instructor/model/instructor.constants";
import type { InstructorActor, InstructorPersona } from "@/entities/instructor/model/instructor.types";
/** The sample teacher, used when nobody is signed in so the sample still has one consistent owner. */
export const EXAMPLE_TEACHER = { id: "1006", name: "Noor Ali" } as const;
export function teachingActor(
  persona: InstructorPersona,
  user: { id: string; displayName: string } | undefined,
  now: string,
  outcome: InstructorActor["outcome"],
): InstructorActor {
  const identity = persona === P.PERSONAL ? user && { id: user.id, name: user.displayName } : undefined;
  return { persona, userId: identity?.id, displayName: identity?.name, now, outcome };
}
