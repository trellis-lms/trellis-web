import { createLocalizedMetadata } from "@/i18n/metadata";
import { ResultsSwitch } from "@/features/learning/learner/results/ResultSwitches";

export const generateMetadata = createLocalizedMetadata("learnerRounds.results.title");

export default function Page() {
  return <ResultsSwitch />;
}
