import { AdminSettingsPage } from "@/features/admin/settings/AdminSettingsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspace.flagsTitle");

export default function Page() {
  return <AdminSettingsPage flags />;
}
