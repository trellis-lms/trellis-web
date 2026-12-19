import { AdminHomeDashboard } from "@/features/admin/home/AdminHomeDashboard";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("admin.dashboard.title");

export default function AdminDashboardPage() {
  return <AdminHomeDashboard />;
}
