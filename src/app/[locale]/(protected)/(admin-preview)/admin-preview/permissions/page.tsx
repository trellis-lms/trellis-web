import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.permissionsTitle");

export default async function Page() {
  if (process.env.NODE_ENV === "development") {
    const { AdminPermissionsPage } = await import("@/features/admin/access/AdminPermissionsPage");
    return <AdminPermissionsPage />;
  }

  notFound();
}
