import { INSTRUCTOR_ERRORS } from "./instructor.constants";
import type { InstructorError } from "./instructor.types";

export type GenericInstructorError = (typeof INSTRUCTOR_ERRORS)[keyof typeof INSTRUCTOR_ERRORS];
const GENERIC: readonly string[] = Object.values(INSTRUCTOR_ERRORS);

/** For a screen with words for the generic errors only: another family's error reads as a failure. */
export const genericErrorKey = (error: InstructorError): GenericInstructorError =>
  GENERIC.includes(error) ? (error as GenericInstructorError) : INSTRUCTOR_ERRORS.FAILURE;
