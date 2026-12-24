import { createLocalizedMetadata } from "@/i18n/metadata";
import { AssignmentsSwitch } from "@/features/learning/learner/assignments/live/AssignmentSwitches";

export const generateMetadata = createLocalizedMetadata("learning.nav.assignmentsAndTests");

export default function Page() {
  return <AssignmentsSwitch />;
}
