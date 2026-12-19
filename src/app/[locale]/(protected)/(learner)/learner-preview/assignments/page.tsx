import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerAssessmentRuntime } from "@/features/learning/shared/assessment/LearnerAssessmentRuntime";

export const generateMetadata = createLocalizedMetadata("learning.nav.assignmentsAndTests");

export default function Page() {
  return <LearnerAssessmentRuntime />;
}
