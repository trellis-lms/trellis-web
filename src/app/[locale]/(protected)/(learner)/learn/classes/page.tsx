import { createLocalizedMetadata } from "@/i18n/metadata";
import { StudentClassesSwitch } from "@/features/learning/learner/classes/live/StudentClassesSwitch";

export const generateMetadata = createLocalizedMetadata("learnerClasses.list.title");

export default function Page() {
  return <StudentClassesSwitch />;
}
