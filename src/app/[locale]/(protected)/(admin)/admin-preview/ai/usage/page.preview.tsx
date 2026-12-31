import { AdminAiUsagePage } from "@/features/admin/ai/AdminAiUsagePage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminAi.views.usage");
export default function Page() {
  return <AdminAiUsagePage />;
}
