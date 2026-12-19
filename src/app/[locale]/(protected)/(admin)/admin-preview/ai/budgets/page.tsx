import { AdminAiBudgetsPage } from "@/features/admin/ai/AdminAiBudgetsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminAi.views.budgets");
export default function Page() {
  return <AdminAiBudgetsPage />;
}
