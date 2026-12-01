import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.grantsTitle");

export default async function Page() {
  if (process.env.NODE_ENV === "development") {
    const { AdminGrantsPage } = await import("@/features/admin/access/AdminGrantsPage");
    return <AdminGrantsPage />;
  }

  notFound();
}
