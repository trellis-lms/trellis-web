import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { SessionSourceRef } from "./assessmentSession.types";
export function sessionSourceFields(source: AssessmentSource): SessionSourceRef {
  return source.kind === SOURCE.COURSE
    ? { source, courseSlug: source.courseSlug, versionId: source.versionId }
    : { source };
}
