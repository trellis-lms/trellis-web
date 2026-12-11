"use client";

import { useLocale, useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import { WORKSPACE_VIEWS } from "@/entities/adminWorkspace/adminWorkspace.constants";
import type {
  Cohort,
  GovernedCourse,
  Organization,
  WorkspaceView,
} from "@/entities/adminWorkspace/adminWorkspace.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatNumber } from "@/shared/lib/format";
import { AdminCollection } from "../shared/AdminCollection";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";

export function AdminGovernanceList({ view }: { view: WorkspaceView }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model, inScope } = useAdminWorkspace();
  const preview = useAdminPreview();
  const common = {
    title: t(`workspaceViews.${view}.title`),
    description: t(`workspaceViews.${view}.description`),
    capability: CAPABILITIES.GOVERNANCE_READ,
  };
  const userLabel = (id: string) => {
    const user = preview.model.users.find((item) => item.id === id && visibleUser(item, preview.persona));
    return user?.name ?? t("workspace.restricted");
  };

  if (view === WORKSPACE_VIEWS.ORGANIZATIONS) {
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
      {
        key: "cohorts",
        header: t("workspace.cohorts"),
        width: proportional(1),
        renderCell: (row) =>
          formatNumber(
            model.cohorts.filter((item) => item.organizationId === row.id && inScope(item.scope)).length,
            locale,
          ),
      },
    ];
    return (
      <AdminCollection
        {...common}
        rows={model.organizations.filter((row) => inScope(row.scope))}
        columns={columns}
        searchText={(row) => `${row.name} ${t(`scopes.${row.scope}`)}`}
      />
    );
  }

  if (view === WORKSPACE_VIEWS.COHORTS) {
    const columns: TableColumn<Cohort>[] = [
      {
        key: "name",
        header: t("workspace.cohort"),
        width: proportional(2),
        renderCell: (row) => (
          <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.cohort(row.id)}>
            {row.name}
          </Link>
        ),
      },
      {
        key: "organizationId",
        header: t("workspace.organization"),
        width: proportional(1),
        renderCell: (row) => model.organizations.find((item) => item.id === row.organizationId)?.name,
      },
      {
        key: "instructorId",
        header: t("workspace.instructor"),
        width: proportional(1),
        renderCell: (row) => userLabel(row.instructorId),
      },
      {
        key: "memberIds",
        header: t("workspace.members"),
        width: proportional(1),
        renderCell: (row) => formatNumber(row.memberIds.length, locale),
      },
    ];
    return (
      <AdminCollection
        {...common}
        rows={model.cohorts.filter((row) => inScope(row.scope))}
        columns={columns}
        searchText={(row) => row.name}
      />
    );
  }

  const columns: TableColumn<GovernedCourse>[] = [
    {
      key: "title",
      header: t("workspace.course"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.course(row.id)}>
          {row.title}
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
      key: "published",
      header: t("fields.state"),
      width: proportional(1),
      renderCell: (row) => t(row.published ? "workspace.published" : "workspace.draft"),
    },
    {
      key: "version",
      header: t("workspace.version"),
      width: proportional(1),
      renderCell: (row) => formatNumber(row.version, locale),
    },
    {
      key: "instructorId",
      header: t("workspace.instructor"),
      width: proportional(1),
      renderCell: (row) => userLabel(row.instructorId),
    },
  ];
  return (
    <AdminCollection
      {...common}
      rows={model.courses.filter((row) => inScope(row.scope))}
      columns={columns}
      searchText={(row) => `${row.title} ${userLabel(row.instructorId)}`}
    />
  );
}
