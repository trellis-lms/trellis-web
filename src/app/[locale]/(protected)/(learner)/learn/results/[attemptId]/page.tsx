import { createLocalizedMetadata } from "@/i18n/metadata";
import { RETURN_TO_PARAM } from "@/shared/navigation/returnTo";
import { ResultDetail } from "@/features/learning/learner/results/ResultDetail";

export const generateMetadata = createLocalizedMetadata("learnerRounds.results.title");

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ attemptId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The id carries colons, which arrive percent-encoded in the segment.
  const { attemptId } = await params;
  const from = (await searchParams)[RETURN_TO_PARAM];
  return (
    <ResultDetail
      attemptId={decodeURIComponent(attemptId)}
      from={typeof from === "string" ? from : undefined}
    />
  );
}
