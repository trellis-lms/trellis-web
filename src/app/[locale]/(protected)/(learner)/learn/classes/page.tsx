import { createLocalizedMetadata } from "@/i18n/metadata";
import { StudentClassesPage } from "@/features/learning/learner/classes/StudentClassesPage";

export const generateMetadata = createLocalizedMetadata("learnerClasses.list.title");

export default function Page() {
  return <StudentClassesPage />;
}
