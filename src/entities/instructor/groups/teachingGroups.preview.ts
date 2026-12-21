import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "../model/instructor.constants";
import { instructorCan } from "../model/instructor.preview";
import type { InstructorPersona } from "../model/instructor.types";
import type { TeachingCohort } from "./teachingGroups.types";
export function canReadTeachingCohort(persona: InstructorPersona, cohort: TeachingCohort): boolean {
  return (
    persona === INSTRUCTOR_PERSONAS.PERSONAL &&
    cohort.scope === INSTRUCTOR_SCOPES.PERSONAL &&
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.GROUP_READ)
  );
}
