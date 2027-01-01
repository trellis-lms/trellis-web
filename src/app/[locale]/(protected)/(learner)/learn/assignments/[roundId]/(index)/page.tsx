import { createLocalizedMetadata } from "@/i18n/metadata";
import { RETURN_TO_PARAM } from "@/shared/navigation/returnTo";
import { AssignmentDetailSwitch } from "@/features/learning/learner/assignments/live/AssignmentSwitches";

export const generateMetadata = createLocalizedMetadata("learnerRounds.assignments.title");

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ roundId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The id carries colons, which arrive percent-encoded in the segment.
  const { roundId } = await params;
  const from = (await searchParams)[RETURN_TO_PARAM];
  return (
    <AssignmentDetailSwitch
      roundId={decodeURIComponent(roundId)}
      from={typeof from === "string" ? from : undefined}
    />
  );
}
