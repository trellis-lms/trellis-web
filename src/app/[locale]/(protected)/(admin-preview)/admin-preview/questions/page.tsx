import { AdminQuestionsPage } from "@/features/admin/content/AdminQuestionsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminContent.views.questions");
export default function Page() {
  return <AdminQuestionsPage />;
}
