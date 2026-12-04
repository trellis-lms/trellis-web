import { AdminAiRunsPage } from "@/features/admin/ai/AdminAiRunsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminAi.views.runs");
export default function Page() {
  return <AdminAiRunsPage />;
}
