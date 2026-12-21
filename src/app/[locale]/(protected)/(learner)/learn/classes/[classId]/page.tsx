import { createLocalizedMetadata } from "@/i18n/metadata";
import { RETURN_TO_PARAM } from "@/shared/navigation/returnTo";
import { StudentClassDetail } from "@/features/learning/learner/classes/StudentClassDetail";

export const generateMetadata = createLocalizedMetadata("learnerClasses.list.title");

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const from = (await searchParams)[RETURN_TO_PARAM];
  return (
    <StudentClassDetail
      classId={decodeURIComponent((await params).classId)}
      from={typeof from === "string" ? from : undefined}
    />
  );
}
