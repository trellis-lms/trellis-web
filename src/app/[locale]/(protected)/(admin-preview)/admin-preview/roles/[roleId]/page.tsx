import { AdminRoleDetailPage } from "@/features/admin/access/AdminRoleDetailPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.rolesTitle");

export default async function Page({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <AdminRoleDetailPage roleId={roleId} />;
}
