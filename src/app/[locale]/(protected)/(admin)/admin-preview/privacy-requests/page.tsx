import { AdminPrivacyPage } from "@/features/admin/compliance/AdminPrivacyPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspace.privacyTitle");

export default function Page() {
  return <AdminPrivacyPage />;
}
