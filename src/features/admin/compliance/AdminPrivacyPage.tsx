"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Selector } from "@astryxdesign/core/Selector";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { PRIVACY_STATES } from "@/entities/adminWorkspace/adminWorkspace.constants";
import type { PrivacyRequest } from "@/entities/adminWorkspace/adminWorkspace.types";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";

export function AdminPrivacyPage({ requestId }: { requestId?: string }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model, inScope } = useAdminWorkspace();
  const preview = useAdminPreview();
  const [status, setStatus] = useState<string>(FILTER_ALL);
  const request = model.privacy.find((row) => row.id === requestId && inScope(row.scope));
  const columns: TableColumn<PrivacyRequest>[] = [
    {
      key: "id",
      header: t("workspace.request"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.privacyRequest(row.id)}>
          {t(`privacyTypes.${row.kind}`)}
        </Link>
      ),
    },
    {
      key: "userId",
      header: t("fields.user"),
      width: proportional(1),
      renderCell: (row) => preview.model.users.find((user) => user.id === row.userId)?.name,
    },
    {
      key: "kind",
      header: t("workspace.requestType"),
      width: proportional(1),
      renderCell: (row) => t(`privacyTypes.${row.kind}`),
    },
    {
      key: "state",
      header: t("fields.state"),
      width: proportional(1),
      renderCell: (row) => t(`privacyStates.${row.state}`),
    },
    {
      key: "createdAt",
      header: t("fields.created"),
      width: proportional(2),
      renderCell: (row) => formatDateTime(row.createdAt, locale),
    },
  ];
  if (requestId) {
    return (
      <AdminPreviewScreen
        title={request ? t(`privacyTypes.${request.kind}`) : t("workspace.privacyTitle")}
        capability={CAPABILITIES.PRIVACY_READ}
        missing={!request}
      >
        {request ? (
          <div className="flex flex-col gap-5">
            <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
              {t("workspace.privacyNote")}
            </p>
            <dl className="grid gap-4 rounded-card border border-border bg-surface p-5 text-sm">
              {[
                [t("fields.state"), t(`privacyStates.${request.state}`)],
                [t("workspace.requestType"), t(`privacyTypes.${request.kind}`)],
                [
                  t("fields.user"),
                  preview.model.users.find((user) => user.id === request.userId)?.name ??
                    t("workspace.restricted"),
                ],
                [t("workspace.time"), formatDateTime(request.createdAt, locale)],
                [t("workspace.retention"), request.retentionReason ?? t("workspace.noRetentionException")],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-fg-muted">{label}</dt>
                  <dd className="mt-1 break-words">{value}</dd>
                </div>
              ))}
            </dl>
            <AdminTechnicalDetails>
              <p>{request.id}</p>
              <p>
                {t("workspace.correlation")}: {request.correlationId}
              </p>
            </AdminTechnicalDetails>
            <Link className="text-sm text-fg-brand" href={ADMIN_ROUTES.audit}>
              {t("workspace.openAudit")}
            </Link>
          </div>
        ) : null}
      </AdminPreviewScreen>
    );
  }
  return (
    <AdminCollection
      title={t("workspace.privacyTitle")}
      description={t("workspace.privacyDescription")}
      capability={CAPABILITIES.PRIVACY_READ}
      rows={model.privacy.filter(
        (row) => inScope(row.scope) && (status === FILTER_ALL || status === row.state),
      )}
      columns={columns}
      searchText={(row) =>
        `${t(`privacyTypes.${row.kind}`)} ${row.correlationId} ${preview.model.users.find((user) => user.id === row.userId)?.name ?? ""}`
      }
      filters={
        <Selector
          label={t("fields.state")}
          value={status}
          options={[
            { value: FILTER_ALL, label: t("workspace.all") },
            ...Object.values(PRIVACY_STATES).map((value) => ({ value, label: t(`privacyStates.${value}`) })),
          ]}
          onChange={setStatus}
        />
      }
    >
      <p className="text-sm text-fg-muted">{t("workspace.privacyNote")}</p>
    </AdminCollection>
  );
}
