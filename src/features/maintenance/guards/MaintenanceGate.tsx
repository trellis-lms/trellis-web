"use client";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan, useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import type { ServerMaintenance } from "@/entities/maintenance/maintenance.server";
import { useMaintenance } from "@/entities/maintenance/maintenance.queries";
import { usePathname } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { MaintenancePage } from "../pages/MaintenancePage";
const MaintenanceAdminLogin = dynamic(() =>
  import("@/features/auth/shared/MaintenanceAdminLogin").then((module) => module.MaintenanceAdminLogin),
);
export function MaintenanceGate({ children, server }: { children: ReactNode; server: ServerMaintenance }) {
  const t = useTranslations("adminAccess.maintenance");
  const state = useMaintenance(server.kind === "view" ? server.view : undefined);
  const session = useSession();
  const me = useMe();
  const { can } = useCan();
  const path = usePathname();
  // A failed server read renders the app until the browser has its own answer.
  if (state.isPending) return server.kind === "failed" ? children : null;
  // Fail open: an unreadable state must not lock everyone out; the backend gate still answers 503 on its own.
  if (!state.data?.enabled) return children;
  // Before hydration the server and the first client render both see a visitor, so they match.
  const signedIn = session.hydrated && session.signedIn;
  const verifiedAdmin = Boolean(
    signedIn && me.isSuccess && !me.isFetching && can(PERMISSIONS.MAINTENANCE_MANAGE),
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
  if (signedIn && (me.isPending || me.isFetching))
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas p-4">
        <p role="status" className="text-sm text-fg-muted">
          {t("verifying")}
        </p>
      </main>
    );
  return <MaintenancePage />;
}
