import { createLocalizedMetadata } from "@/i18n/metadata";
import { AssignmentsPage } from "@/features/learning/learner/courses/AssignmentsPage";

export const generateMetadata = createLocalizedMetadata("learning.nav.assignmentsAndTests");

export default function Page() {
  return <AssignmentsPage />;
}
