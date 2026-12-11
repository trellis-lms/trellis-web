import {
  MATERIAL_SCANS,
  MATERIAL_LICENSES,
  MATERIAL_MAX_BYTES,
  MATERIAL_PDF_MIME,
} from "./material.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "../model/instructor.constants";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type { LearningDocument } from "./material.types";
export function canReadDocument(
  model: InstructorModel,
  persona: InstructorPersona,
  document: LearningDocument,
) {
  return (
    instructorCan(persona, C.DOCUMENT_READ) &&
    model.courses.some(
      (course) => course.course.slug === document.courseSlug && instructorCanReadCourse(persona, course),
    )
  );
}
export function documentEligible(document: LearningDocument): boolean {
  return (
    document.scan === MATERIAL_SCANS.CLEAN &&
    document.license === MATERIAL_LICENSES.PERMITTED &&
    document.mime === MATERIAL_PDF_MIME &&
    document.sizeBytes > 0 &&
    document.sizeBytes <= MATERIAL_MAX_BYTES
  );
}
export function lessonWithdrawn(
  model: InstructorModel,
  courseSlug: string,
  versionId: string,
  lessonId: string,
): boolean {
  return model.withdrawals.some(
    (item) => item.courseSlug === courseSlug && item.versionId === versionId && item.lessonId === lessonId,
  );
}
