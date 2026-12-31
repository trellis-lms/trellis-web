import { AdminProjectionsPage } from "@/features/admin/operations/AdminProjectionsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.operations.views.projections");

export default function Page() {
  return <AdminProjectionsPage />;
}
