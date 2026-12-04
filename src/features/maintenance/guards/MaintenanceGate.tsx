"use client";
import { useTranslations } from "next-intl";
import { MaintenanceAdminLogin } from "@/features/auth/shared/MaintenanceAdminLogin";
import type { ReactNode } from "react";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { isMaintenanceAdmin, useMaintenancePreview } from "@/entities/maintenance/maintenance.preview";
import { usePathname } from "@/i18n/navigation";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { MaintenancePage } from "../pages/MaintenancePage";
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const t = useTranslations("adminAccess.maintenance");
  const state = useMaintenancePreview();
  const session = useSession();
  const me = useMe();
  const path = usePathname();
  if (!state || !session.hydrated) return null;
  if (!state.enabled) return children;
  const verifiedAdmin = Boolean(
    session.tokens && me.isSuccess && !me.isError && !me.isFetching && isMaintenanceAdmin(me.data),
  );
  if (verifiedAdmin) return children;
  if (path === AUTH_ROUTES.login) return <MaintenanceAdminLogin />;
  if (session.tokens && (me.isPending || me.isFetching))
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas p-4">
        <p role="status" className="text-sm text-fg-muted">
          {t("verifying")}
        </p>
      </main>
    );
  return <MaintenancePage />;
}
