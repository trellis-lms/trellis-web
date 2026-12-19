import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearningClassesPage } from "@/features/learning/learner/courses/LearningClassesPage";

export const generateMetadata = createLocalizedMetadata("learning.nav.myClasses");

export default function Page() {
  return <LearningClassesPage />;
}
