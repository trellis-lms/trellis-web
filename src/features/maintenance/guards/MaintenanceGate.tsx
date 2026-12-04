"use client";
import type { ReactNode } from "react";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { isMaintenanceAdmin, useMaintenancePreview } from "@/entities/maintenance/maintenance.preview";
import { usePathname } from "@/i18n/navigation";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { MaintenancePage } from "../pages/MaintenancePage";
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const state = useMaintenancePreview();
  const session = useSession();
  const me = useMe();
  const path = usePathname();
  if (!state || !session.hydrated) return null;
  if (!state.enabled || path === AUTH_ROUTES.login || isMaintenanceAdmin(me.data)) return children;
  if (session.tokens && me.isPending) return null;
  return <MaintenancePage />;
}
