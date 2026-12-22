import { createLocalizedMetadata } from "@/i18n/metadata";
import { PracticeEditor } from "@/features/learning/learner/practice/PracticeEditor";

export const generateMetadata = createLocalizedMetadata("selfStudy.editor.trailNew");

export default function Page() {
  return <PracticeEditor />;
}
