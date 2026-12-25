import { createLocalizedMetadata } from "@/i18n/metadata";
import { StudentPostSwitch } from "@/features/learning/learner/classes/live/StudentClassesSwitch";

export const generateMetadata = createLocalizedMetadata("classPosts.title");

export default async function Page({ params }: { params: Promise<{ postId: string }> }) {
  return <StudentPostSwitch postId={decodeURIComponent((await params).postId)} />;
}
