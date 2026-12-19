import type { ReactNode } from "react";
import { AdminSettingsLayout } from "@/features/admin/settings/AdminSettingsLayout";

export default function AdminSettingsRouteLayout({ children }: { children: ReactNode }) {
  return <AdminSettingsLayout>{children}</AdminSettingsLayout>;
}
