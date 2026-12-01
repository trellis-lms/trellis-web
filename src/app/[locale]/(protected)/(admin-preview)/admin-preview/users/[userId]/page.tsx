import { AdminUserDetailPage } from "@/features/admin/users/AdminUserDetailPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.users.detail");

export default async function Page({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return <AdminUserDetailPage userId={userId} />;
}
