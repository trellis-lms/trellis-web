import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { SessionSourceRef } from "./assessmentSession.types";
export function sessionSourceFields(source: AssessmentSource): SessionSourceRef {
  return { source };
}
