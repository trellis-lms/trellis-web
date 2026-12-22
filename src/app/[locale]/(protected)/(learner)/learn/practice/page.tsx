import { createLocalizedMetadata } from "@/i18n/metadata";
import { PracticeHome } from "@/features/learning/learner/practice/PracticeHome";

export const generateMetadata = createLocalizedMetadata("selfStudy.title");

export default function Page() {
  return <PracticeHome />;
}
