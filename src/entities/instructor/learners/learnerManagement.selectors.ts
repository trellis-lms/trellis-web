import { instructorCan } from "../model/instructor.preview";
import { canReadTeachingCohort } from "../groups/teachingGroups.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "../model/instructor.constants";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import { LEARNER_STATES as S } from "./learnerManagement.constants";
import type { ClassStudent } from "./learnerManagement.types";

// Mock progress, stable per student until real learning progress is joined in.
const SAMPLE_PROGRESS = [65, 35, 80] as const;
const SAMPLE_PROGRESS_FALLBACK = 0;

/** Every member of every class the teacher may read; a student in two classes is one row. */
export function listClassStudents(model: InstructorModel, persona: InstructorPersona): ClassStudent[] {
  if (!instructorCan(persona, C.LEARNER_READ)) return [];
  const byId = new Map<string, ClassStudent>();
  for (const cohort of model.teachingCohorts) {
    if (!canReadTeachingCohort(persona, cohort)) continue;
    for (const member of cohort.members) {
      const known = byId.get(member.id);
      if (known) {
        known.classes.push({ id: cohort.id, name: cohort.name });
        continue;
      }
      const suspended = model.suspendedLearners.find((item) => item.id === member.id);
      byId.set(member.id, {
        id: member.id,
        name: member.name,
        email: `learner${member.id}@example.test`,
        classes: [{ id: cohort.id, name: cohort.name }],
        state: suspended ? S.SUSPENDED : S.ACTIVE,
        progress: SAMPLE_PROGRESS[Number(member.id) % SAMPLE_PROGRESS.length] ?? SAMPLE_PROGRESS_FALLBACK,
        reason: suspended?.reason ?? "",
      });
    }
  }
  return [...byId.values()];
}

export const isLearnerSuspended = (model: InstructorModel, learnerId: string | undefined) =>
  model.suspendedLearners.some((item) => item.id === learnerId);

export function findClassStudent(model: InstructorModel, persona: InstructorPersona, id: string) {
  return listClassStudents(model, persona).find((student) => student.id === id);
}
