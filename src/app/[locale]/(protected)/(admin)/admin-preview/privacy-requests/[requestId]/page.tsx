import { AdminPrivacyPage } from "@/features/admin/compliance/AdminPrivacyPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspace.privacyTitle");

export default async function Page({ params }: { params: Promise<{ requestId: string }> }) {
  const { requestId } = await params;
  return <AdminPrivacyPage requestId={requestId} />;
}
