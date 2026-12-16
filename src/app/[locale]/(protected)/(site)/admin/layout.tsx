import type { ReactNode } from "react";
import { ADMIN_ENTRY_PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { AdminShell } from "./_components/AdminShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={ADMIN_ENTRY_PERMISSIONS}>
      <AdminShell>{children}</AdminShell>
    </RequirePermission>
  );
}
