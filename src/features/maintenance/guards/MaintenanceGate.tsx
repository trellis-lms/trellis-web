"use client";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { isMaintenanceAdmin, useMaintenancePreview } from "@/entities/maintenance/maintenance.preview";
import { usePathname } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { MaintenancePage } from "../pages/MaintenancePage";
const MaintenanceAdminLogin = dynamic(() =>
  import("@/features/auth/shared/MaintenanceAdminLogin").then((module) => module.MaintenanceAdminLogin),
);
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const t = useTranslations("adminAccess.maintenance");
  const state = useMaintenancePreview();
  const session = useSession();
  const me = useMe();
  const path = usePathname();
  if (!state || !session.hydrated) return null;
  if (!state.enabled) return children;
  const verifiedAdmin = Boolean(
    session.signedIn && me.isSuccess && !me.isError && !me.isFetching && isMaintenanceAdmin(me.data),
  );
  if (verifiedAdmin) return children;
  if (
    path === AUTH_ROUTES.login ||
    path === SITE_ROUTES.admin ||
    path.startsWith(`${SITE_ROUTES.admin}/`) ||
    path === ADMIN_PREVIEW_ROUTES.root ||
    path.startsWith(`${ADMIN_PREVIEW_ROUTES.root}/`)
  )
    return <MaintenanceAdminLogin />;
  if (session.signedIn && (me.isPending || me.isFetching))
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas p-4">
        <p role="status" className="text-sm text-fg-muted">
          {t("verifying")}
        </p>
      </main>
    );
  return <MaintenancePage />;
}
