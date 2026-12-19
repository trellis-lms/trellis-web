import { createLocalizedMetadata } from "@/i18n/metadata";
import { ResultsPage } from "@/features/learning/learner/results/ResultsPage";

export const generateMetadata = createLocalizedMetadata("learnerRounds.results.title");

export default function Page() {
  return <ResultsPage />;
}
