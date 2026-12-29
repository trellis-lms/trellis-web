import { AdminMailSettingsPage } from "@/features/admin/email/AdminMailSettingsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminEmail.title");

export default function Page() {
  return <AdminMailSettingsPage />;
}
