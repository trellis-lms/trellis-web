import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.rolesTitle");

export default async function Page({ params }: { params: Promise<{ roleId: string }> }) {
  if (process.env.NODE_ENV === "development") {
    const { AdminRoleDetailPage } = await import("@/features/admin/access/AdminRoleDetailPage");
    const { roleId } = await params;
    return <AdminRoleDetailPage roleId={roleId} />;
  }

  notFound();
}
