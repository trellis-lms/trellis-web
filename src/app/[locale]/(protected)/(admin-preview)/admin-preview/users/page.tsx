import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.users.title");

export default async function Page() {
  if (process.env.NODE_ENV === "development") {
    const { AdminUsersPage } = await import("@/features/admin/users/AdminUsersPage");
    return <AdminUsersPage />;
  }

  notFound();
}
