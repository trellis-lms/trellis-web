import { createLocalizedMetadata } from "@/i18n/metadata";
import { PersonalClassEnrollment } from "@/features/learning/learner/courses/PersonalClassEnrollment";

export const generateMetadata = createLocalizedMetadata("learning.nav.myClasses");

export default function Page() {
  return <PersonalClassEnrollment />;
}
