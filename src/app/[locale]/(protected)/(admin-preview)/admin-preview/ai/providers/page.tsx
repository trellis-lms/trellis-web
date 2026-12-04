import { AdminAiProvidersPage } from "@/features/admin/ai/AdminAiProvidersPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminAi.views.providers");
export default function Page() {
  return <AdminAiProvidersPage />;
}
