import { createLocalizedMetadata } from "@/i18n/metadata";
import { PracticeEditor } from "@/features/learning/learner/practice/PracticeEditor";

export const generateMetadata = createLocalizedMetadata("selfStudy.title");

export default async function Page({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  return <PracticeEditor setId={decodeURIComponent(setId)} />;
}
