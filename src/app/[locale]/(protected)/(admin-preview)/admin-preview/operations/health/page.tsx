import { AdminHealthPage } from "@/features/admin/operations/AdminHealthPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.operations.views.health");

export default function Page() {
  return <AdminHealthPage />;
}
