import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.users.detail");

export default async function Page({ params }: { params: Promise<{ userId: string }> }) {
  if (process.env.NODE_ENV === "development") {
    const { AdminUserDetailPage } = await import("@/features/admin/users/AdminUserDetailPage");
    const { userId } = await params;
    return <AdminUserDetailPage userId={userId} />;
  }

  notFound();
}
