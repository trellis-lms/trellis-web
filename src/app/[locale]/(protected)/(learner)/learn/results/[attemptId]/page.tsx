import { createLocalizedMetadata } from "@/i18n/metadata";
import { ResultDetail } from "@/features/learning/learner/results/ResultDetail";

export const generateMetadata = createLocalizedMetadata("learnerRounds.results.title");

export default async function Page({ params }: { params: Promise<{ attemptId: string }> }) {
  // The id carries colons, which arrive percent-encoded in the segment.
  const { attemptId } = await params;
  return <ResultDetail attemptId={decodeURIComponent(attemptId)} />;
}
