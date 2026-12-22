"use client";

import { useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { Organization } from "@/entities/adminWorkspace/adminWorkspace.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AdminCollection } from "../shared/AdminCollection";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";

export function AdminGovernanceList() {
  const t = useTranslations("adminAccess");
  const { model, inScope } = useAdminWorkspace();
  const preview = useAdminPreview();
  const userLabel = (id: string) => {
    const user = preview.model.users.find((item) => item.id === id && visibleUser(item, preview.persona));
    return user?.name ?? t("workspace.restricted");
  };
  const columns: TableColumn<Organization>[] = [
    {
      key: "name",
      header: t("workspace.organization"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.organization(row.id)}>
          {row.name}
        </Link>
      ),
    },
    {
      key: "scope",
      header: t("fields.scope"),
      width: proportional(1),
      renderCell: (row) => t(`scopes.${row.scope}`),
    },
    {
      key: "ownerId",
      header: t("workspace.owner"),
      width: proportional(1),
      renderCell: (row) => userLabel(row.ownerId),
    },
  ];
  return (
    <AdminCollection
      title={t("workspaceViews.organizations.title")}
      description={t("workspaceViews.organizations.description")}
      capability={CAPABILITIES.GOVERNANCE_READ}
      rows={model.organizations.filter((row) => inScope(row.scope))}
      columns={columns}
      searchText={(row) => `${row.name} ${t(`scopes.${row.scope}`)}`}
    />
  );
}
