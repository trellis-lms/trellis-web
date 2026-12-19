import { createLocalizedMetadata } from "@/i18n/metadata";
import { AssignmentDetail } from "@/features/learning/learner/assignments/AssignmentDetail";

export const generateMetadata = createLocalizedMetadata("learnerRounds.assignments.title");

export default async function Page({ params }: { params: Promise<{ roundId: string }> }) {
  // The id carries colons, which arrive percent-encoded in the segment.
  const { roundId } = await params;
  return <AssignmentDetail roundId={decodeURIComponent(roundId)} />;
}
