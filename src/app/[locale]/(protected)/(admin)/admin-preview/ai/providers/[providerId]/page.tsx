import { AdminAiProvidersPage } from "@/features/admin/ai/AdminAiProvidersPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminAi.views.providers");
export default async function Page({ params }: { params: Promise<{ providerId: string }> }) {
  const { providerId } = await params;
  return <AdminAiProvidersPage providerId={providerId} />;
}
