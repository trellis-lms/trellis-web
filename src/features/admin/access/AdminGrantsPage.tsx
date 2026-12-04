"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CAPABILITIES, COMMANDS } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope, visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { PreviewCommand } from "@/entities/identityAdmin/identityAdmin.types";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { GrantTable } from "../shared/access/GrantTable";
import { AccessActionDialog } from "../shared/access/AccessActionDialog";
import { previewCommand } from "../shared/access/adminPreview.commands";

export function AdminGrantsPage() {
  const t = useTranslations("adminAccess");
  const { model, persona, can } = useAdminPreview();
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<PreviewCommand | null>(null);
  const grants = model.grants.filter((grant) => {
    const user = model.users.find((item) => item.id === grant.userId);
    return (
      user &&
      visibleUser(user, persona) &&
      visibleScope(grant.scope, persona) &&
      `${user.name} ${user.email} ${t(`roles.${grant.role}.name`)} ${t(`scopes.${grant.scope}`)}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );
  });
  return (
    <>
      <AdminPreviewScreen
        title={t("access.grantsTitle")}
        description={t("access.grantsDescription")}
        capability={CAPABILITIES.ACCESS_READ}
        actions={
          can(CAPABILITIES.ACCESS_WRITE) ? (
            <Button
              variant="primary"
              label={t("actions.grant")}
              onClick={() => setAction(previewCommand(COMMANDS.GRANT))}
            />
          ) : undefined
        }
      >
        <div className="flex flex-col gap-5">
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t("access.scopeNote")}</p>
          <TextInput label={t("access.search")} value={search} onChange={setSearch} />
          {grants.length ? (
            <GrantTable grants={grants} onAction={setAction} />
          ) : (
            <EmptyState title={t("access.noGrants")} description={t("users.clearHint")} />
          )}
        </div>
      </AdminPreviewScreen>
      {action ? <AccessActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
