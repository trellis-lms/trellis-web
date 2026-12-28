"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { usePathname } from "@/i18n/navigation";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { LogIn, Wrench } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { SettingsLayout, type SettingsNavItem } from "@/ui/layout/SettingsLayout";

/**
 * The admin Settings page: one section per setting that exists today. A section is added by adding
 * an entry here and a route under `admin/settings/`; there are no placeholder sections.
 */
export function AdminSettingsLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("adminAccess.settings");
  const tMaintenance = useTranslations("adminAccess.maintenance");
  const tSignIn = useTranslations("adminAccess.authMethods");
  const pathname = usePathname();
  const { can } = useCan();

  const items: SettingsNavItem[] = [
    ...(can(PERMISSIONS.MAINTENANCE_MANAGE) || can(PERMISSIONS.SETTINGS_READ)
      ? [
          {
            key: "maintenance",
            label: tMaintenance("title"),
            icon: Wrench,
            href: ADMIN_ROUTES.maintenance,
            isSelected: pathname === ADMIN_ROUTES.maintenance,
          },
        ]
      : []),
    ...(can(PERMISSIONS.SETTINGS_READ)
      ? [
          {
            key: "signIn",
            label: tSignIn("title"),
            icon: LogIn,
            href: ADMIN_ROUTES.signIn,
            isSelected: pathname === ADMIN_ROUTES.signIn,
          },
        ]
      : []),
  ];

  return (
    <PageShell title={t("title")} description={t("description")}>
      <SettingsLayout navLabel={t("navLabel")} items={items}>
        {children}
      </SettingsLayout>
    </PageShell>
  );
}
