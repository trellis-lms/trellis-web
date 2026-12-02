import { AdminQuestionsPage } from "@/features/admin/content/AdminQuestionsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminContent.views.questions");
export default async function Page({ params }: { params: Promise<{ questionId: string }> }) {
  const { questionId } = await params;
  return <AdminQuestionsPage questionId={questionId} />;
}
