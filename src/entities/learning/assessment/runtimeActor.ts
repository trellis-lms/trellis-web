import { INSTRUCTOR_PERSONAS as P } from "@/entities/instructor/model/instructor.constants";
import type { InstructorActor, InstructorPersona } from "@/entities/instructor/model/instructor.types";
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
/**
 * The sample teacher (Lan Chi) owns every class, exam and round of the shared sample, whichever
 * account is signed in, so a student account opening the app first still finds the teacher's work.
 */
export const EXAMPLE_TEACHER = { id: ACCOUNT_PREVIEW_USER_IDS.ADMIN, name: "Lan Chi" } as const;
export function teachingActor(
  persona: InstructorPersona,
  user: { id: string; displayName: string } | undefined,
  now: string,
  outcome: InstructorActor["outcome"],
): InstructorActor {
  const identity = persona === P.PERSONAL ? user && { id: user.id, name: user.displayName } : undefined;
  return { persona, userId: identity?.id, displayName: identity?.name, now, outcome };
}
