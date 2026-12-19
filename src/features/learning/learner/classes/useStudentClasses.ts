"use client";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useLearnerRounds } from "../assignments/useLearnerRounds";
import { studentClasses, studentFigures } from "./studentClasses.utils";

/**
 * The signed-in student's classes, rounds and hand-ins, all read from the store the teacher writes to.
 * `available` is false where no sample store is mounted (the real-backend mode).
 */
export function useStudentClasses() {
  const preview = useOptionalInstructorPreview(),
    { available, rounds, results } = useLearnerRounds();
  const memberId = preview?.learnerIdentity.id ?? "";
  const classes = preview ? studentClasses(preview.model, memberId, rounds, results) : [];
  return {
    available: Boolean(preview) && available,
    preview,
    memberId,
    classes,
    rounds,
    results,
    figures: studentFigures(rounds, results),
  };
}
