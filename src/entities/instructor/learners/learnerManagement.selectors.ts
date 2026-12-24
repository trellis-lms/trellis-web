import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import { instructorCan } from "../model/instructor.preview";
import { canReadTeachingCohort } from "../groups/teachingGroups.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "../model/instructor.constants";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type { ClassStudent } from "./learnerManagement.types";

// A mock address made from the name: the member id behind it must not reach the screen.
export const sampleEmail = (name: string) => `${normalizeAnswer(name).replaceAll(" ", ".")}@example.test`;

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
      byId.set(member.id, {
        id: member.id,
        name: member.name,
        email: sampleEmail(member.name),
        classes: [{ id: cohort.id, name: cohort.name }],
      });
    }
  }
  return [...byId.values()];
}

export function findClassStudent(model: InstructorModel, persona: InstructorPersona, id: string) {
  return listClassStudents(model, persona).find((student) => student.id === id);
}
