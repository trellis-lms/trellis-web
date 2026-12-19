import { createLocalizedMetadata } from "@/i18n/metadata";
import { StudentClassDetail } from "@/features/learning/learner/classes/StudentClassDetail";

export const generateMetadata = createLocalizedMetadata("learnerClasses.list.title");

export default async function Page({ params }: { params: Promise<{ classId: string }> }) {
  return <StudentClassDetail classId={decodeURIComponent((await params).classId)} />;
}
