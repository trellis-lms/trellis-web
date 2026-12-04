"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, SCOPE_IDS } from "@/entities/identityAdmin/identityAdmin.constants";
import { WORKSPACE_ACTIONS } from "@/entities/adminWorkspace/adminWorkspace.constants";
import { NOTIFICATION_STATUSES } from "@/entities/notification/notification.constants";
import type { AdminAnnouncement, WorkspaceCommand } from "@/entities/adminWorkspace/adminWorkspace.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { AnnouncementDetail, AnnouncementStatus } from "./AnnouncementDetail";
import { WorkspaceActionDialog } from "../shared/WorkspaceActionDialog";

export function AdminAnnouncementsPage({ announcementId }: { announcementId?: string }) {
  const t = useTranslations("adminAccess");
  const { model, inScope } = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [action, setAction] = useState<WorkspaceCommand | null>(null);
  const announcement = model.announcements.find((row) => row.id === announcementId && inScope(row.scope));
  const writable = can(CAPABILITIES.ANNOUNCEMENTS_WRITE);

  function actions(row: AdminAnnouncement) {
    if (!writable) {
      return null;
    }
    const values = { target: row.id, scope: row.scope, expectedRevision: row.revision, reason: "" };
    return (
      <div className="flex flex-wrap gap-2">
        {row.status === NOTIFICATION_STATUSES.DRAFT ? (
          <>
            <Button
              size="sm"
              label={t("workspace.edit")}
              onClick={() =>
                setAction({
                  ...values,
                  kind: WORKSPACE_ACTIONS.SAVE_ANNOUNCEMENT,
                  title: row.title,
                  body: row.body,
                  audience: row.audience,
                  severity: row.severity,
                })
              }
            />
            <Button
              size="sm"
              variant="primary"
              label={t("workspaceActions.publishAnnouncement")}
              onClick={() => setAction({ ...values, kind: WORKSPACE_ACTIONS.PUBLISH_ANNOUNCEMENT })}
            />
          </>
        ) : null}
        {row.status === NOTIFICATION_STATUSES.PUBLISHED ? (
          <Button
            size="sm"
            variant="destructive"
            label={t("workspaceActions.archiveAnnouncement")}
            onClick={() => setAction({ ...values, kind: WORKSPACE_ACTIONS.ARCHIVE_ANNOUNCEMENT })}
          />
        ) : null}
      </div>
    );
  }

  const columns: TableColumn<AdminAnnouncement>[] = [
    {
      key: "title",
      header: t("workspace.title"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.announcement(row.id)}>
          {row.title}
        </Link>
      ),
    },
    {
      key: "status",
      header: t("fields.state"),
      width: proportional(1),
      renderCell: (row) => <AnnouncementStatus status={row.status} />,
    },
    {
      key: "audience",
      header: t("workspace.audience"),
      width: proportional(1),
      renderCell: (row) => t(`notificationAudiences.${row.audience}`),
    },
    { key: "id", header: t("fields.actions"), width: proportional(2), renderCell: actions },
  ];

  return (
    <>
      {announcementId ? (
        <AdminPreviewScreen
          title={announcement?.title ?? t("workspace.announcementsTitle")}
          description={t("announcement.description")}
          capability={CAPABILITIES.ANNOUNCEMENTS_READ}
          missing={!announcement}
          actions={announcement ? actions(announcement) : undefined}
        >
          {announcement ? <AnnouncementDetail announcement={announcement} /> : null}
        </AdminPreviewScreen>
      ) : (
        <AdminCollection
          title={t("workspace.announcementsTitle")}
          description={t("workspace.announcementsDescription")}
          capability={CAPABILITIES.ANNOUNCEMENTS_READ}
          rows={model.announcements.filter((row) => inScope(row.scope))}
          columns={columns}
          searchText={(row) => `${row.title} ${t(`notificationStates.${row.status}`)}`}
          actions={
            writable ? (
              <Button
                variant="primary"
                label={t("workspace.newAnnouncement")}
                onClick={() =>
                  setAction({
                    kind: WORKSPACE_ACTIONS.SAVE_ANNOUNCEMENT,
                    target: "",
                    scope: SCOPE_IDS.ACADEMY,
                    reason: "",
                    title: "",
                    body: "",
                  })
                }
              />
            ) : undefined
          }
        >
          <p className="text-sm text-fg-muted">{t("workspace.deliveryUnavailable")}</p>
        </AdminCollection>
      )}
      {action ? <WorkspaceActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
