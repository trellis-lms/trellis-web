"use client";

import { useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_ROLES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import { activeGrant, visibleScope, visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { AdminRole } from "@/entities/identityAdmin/identityAdmin.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";

export function AdminRolesPage() {
  const t = useTranslations("adminAccess");
  const { model, persona } = useAdminPreview();
  const columns: TableColumn<AdminRole>[] = [
    {
      key: "id",
      header: t("fields.role"),
      width: proportional(2),
      renderCell: (role) => (
        <div className="flex flex-col gap-2">
          <Link href={ADMIN_PREVIEW_ROUTES.role(role.id)} className="font-semibold text-fg-brand">
            {t(`roles.${role.id}.name`)}
          </Link>
          <p className="text-xs text-fg-muted">{t(`roles.${role.id}.description`)}</p>
        </div>
      ),
    },
    {
      key: "capabilities",
      header: t("access.capabilities"),
      width: proportional(3),
      renderCell: (role) => (
        <ul className="flex flex-wrap gap-2">
          {role.capabilities.map((capability) => (
            <li key={capability} className="rounded-control bg-surface-sunken px-2 py-1 text-xs">
              {t(`capabilities.${capability}`)}
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: "count",
      header: t("access.assignments"),
      renderCell: (role) =>
        t("access.assignmentCount", {
          count: model.grants.filter(
            (grant) =>
              grant.role === role.id &&
              activeGrant(grant) &&
              visibleScope(grant.scope, persona) &&
              model.users.some((user) => user.id === grant.userId && visibleUser(user, persona)),
          ).length,
        }),
    },
  ];
  return (
    <AdminPreviewScreen
      title={t("access.rolesTitle")}
      description={t("access.rolesDescription")}
      capability={CAPABILITIES.ACCESS_READ}
    >
      <div className="min-w-0 rounded-control border border-border bg-surface">
        <Table data={[...ADMIN_ROLES]} columns={columns} idKey={ROW_ID_KEY} />
      </div>
    </AdminPreviewScreen>
  );
}
