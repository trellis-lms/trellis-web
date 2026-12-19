import { createLocalizedMetadata } from "@/i18n/metadata";
import { AssignmentsBoard } from "@/features/learning/learner/assignments/AssignmentsBoard";

export const generateMetadata = createLocalizedMetadata("learning.nav.assignmentsAndTests");

export default function Page() {
  return <AssignmentsBoard />;
}
