import type { ReactNode } from "react";
import { ADMIN_ENTRY_PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";

/** The real-backend admin screens. Each page still checks its own permission. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RequirePermission permission={ADMIN_ENTRY_PERMISSIONS}>{children}</RequirePermission>;
}
