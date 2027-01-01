"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, COMMANDS } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_ROLES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import { visibleScope, visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { PreviewCommand } from "@/entities/identityAdmin/identityAdmin.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { GrantTable } from "../shared/access/GrantTable";
import { previewCommand } from "../shared/access/adminPreview.commands";
import { TrailName } from "@/shared/navigation/TrailName";

// Loaded only when someone changes a grant.
const AccessActionDialog = dynamic(
  () => import("../shared/access/AccessActionDialog").then((module) => module.AccessActionDialog),
  { loading: () => null },
);

export function AdminRoleDetailPage({ roleId }: { roleId: string }) {
  const t = useTranslations("adminAccess");
  const { model, persona, can } = useAdminPreview();
  const [action, setAction] = useState<PreviewCommand | null>(null);
  const role = ADMIN_ROLES.find((item) => item.id === roleId);
  const grants = model.grants.filter(
    (grant) =>
      grant.role === roleId &&
      visibleScope(grant.scope, persona) &&
      model.users.some((user) => user.id === grant.userId && visibleUser(user, persona)),
  );
  return (
    <>
      <AdminPreviewScreen
        title={role ? t(`roles.${role.id}.name`) : t("access.rolesTitle")}
        description={role ? t(`roles.${role.id}.description`) : undefined}
        capability={CAPABILITIES.ACCESS_READ}
        missing={!role}
        actions={
          role && can(CAPABILITIES.ACCESS_WRITE) ? (
            <Button
              variant="primary"
              label={t("actions.grant")}
              onClick={() => setAction(previewCommand(COMMANDS.GRANT, { role: role.id }))}
            />
          ) : undefined
        }
      >
        {role ? (
          <div className="flex flex-col gap-6">
            <TrailName name={t(`roles.${role.id}.name`)} />
            <Link href={ADMIN_PREVIEW_ROUTES.roles} className="text-sm text-fg-brand">
              {t("access.back")}
            </Link>
            <section className="rounded-card border border-border bg-surface p-5">
              <h2 className="text-base font-semibold">{t("access.capabilities")}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {role.capabilities.map((capability) => (
                  <li key={capability} className="text-sm">
                    <p className="font-medium">{t(`capabilities.${capability}`)}</p>
                    <p className="mt-1 text-xs text-fg-muted">{t(`capabilityDescriptions.${capability}`)}</p>
                  </li>
                ))}
              </ul>
            </section>
            <h2 className="text-base font-semibold">{t("access.assignments")}</h2>
            {grants.length ? (
              <GrantTable grants={grants} onAction={setAction} />
            ) : (
              <EmptyState title={t("access.noGrants")} description={t("access.noGrantsHint")} />
            )}
          </div>
        ) : null}
      </AdminPreviewScreen>
      {action ? <AccessActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
