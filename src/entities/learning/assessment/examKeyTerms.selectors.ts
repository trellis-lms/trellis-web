import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { KEY_TERM_ERRORS } from "./examKeyTerms.constants";
import type { KeyTermError } from "./examKeyTerms.types";

export type KeyTermErrorKey = (typeof INSTRUCTOR_ERRORS)[keyof typeof INSTRUCTOR_ERRORS] | KeyTermError;

const KNOWN_ERRORS: readonly string[] = [
  ...Object.values(INSTRUCTOR_ERRORS),
  ...Object.values(KEY_TERM_ERRORS),
];

/** The key-term commands answer with the generic and key-term errors; anything else reads as a failure. */
export function keyTermErrorKey(error: InstructorError): KeyTermErrorKey {
  return KNOWN_ERRORS.includes(error) ? (error as KeyTermErrorKey) : INSTRUCTOR_ERRORS.FAILURE;
}
