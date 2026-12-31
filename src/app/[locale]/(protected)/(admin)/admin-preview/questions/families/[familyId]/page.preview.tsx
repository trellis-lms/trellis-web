import { AdminQuestionFamilyPage } from "@/features/admin/content/AdminQuestionFamilyPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminContent.views.questions");
export default async function Page({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  return <AdminQuestionFamilyPage familyId={familyId} />;
}
