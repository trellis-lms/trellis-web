"use client";

import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { useLocale, useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, COMMANDS, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import { activeGrant } from "@/entities/identityAdmin/identityAdmin.preview";
import type { AdminGrant, PreviewCommand } from "@/entities/identityAdmin/identityAdmin.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useAdminPreview } from "../providers/AdminPreviewProvider";
import { previewCommand } from "./adminPreview.commands";

export function GrantTable({
  grants,
  onAction,
}: {
  grants: AdminGrant[];
  onAction: (command: PreviewCommand) => void;
}) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model, can } = useAdminPreview();
  const columns: TableColumn<AdminGrant>[] = [
    {
      key: "userId",
      header: t("fields.subject"),
      width: proportional(2),
      renderCell: (grant) => (
        <Link href={ADMIN_ROUTES.user(grant.userId)} className="font-medium text-fg-brand">
          {model.users.find((user) => user.id === grant.userId)?.name}
        </Link>
      ),
    },
    {
      key: "role",
      header: t("fields.role"),
      width: proportional(2),
      renderCell: (grant) => (
        <Link href={ADMIN_PREVIEW_ROUTES.role(grant.role)}>{t(`roles.${grant.role}.name`)}</Link>
      ),
    },
    { key: "scope", header: t("fields.scope"), renderCell: (grant) => t(`scopes.${grant.scope}`) },
    {
      key: "expiresAt",
      header: t("fields.expiry"),
      width: proportional(1),
      renderCell: (grant) => (grant.expiresAt ? formatDateTime(grant.expiresAt, locale) : t("expiry.never")),
    },
    {
      key: "revoked",
      header: t("fields.state"),
      width: proportional(1),
      renderCell: (grant) =>
        t(
          grant.revoked
            ? "grantStates.revoked"
            : activeGrant(grant)
              ? "grantStates.active"
              : "grantStates.expired",
        ),
    },
    {
      key: "id",
      header: t("fields.actions"),
      width: proportional(1),
      renderCell: (grant) =>
        can(CAPABILITIES.ACCESS_WRITE) && activeGrant(grant) ? (
          <Button
            variant="ghost"
            size="sm"
            label={t("actions.revoke")}
            onClick={() =>
              onAction(
                previewCommand(COMMANDS.REVOKE, {
                  userId: grant.userId,
                  grantId: grant.id,
                  scope: grant.scope,
                }),
              )
            }
          />
        ) : null,
    },
  ];
  return (
    <div className="min-w-0 rounded-control border border-border bg-surface">
      <Table data={grants} columns={columns} idKey={ROW_ID_KEY} hasHover />
    </div>
  );
}
