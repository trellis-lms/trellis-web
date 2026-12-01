import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.rolesTitle");

export default async function Page() {
  if (process.env.NODE_ENV === "development") {
    const { AdminRolesPage } = await import("@/features/admin/access/AdminRolesPage");
    return <AdminRolesPage />;
  }

  notFound();
}
