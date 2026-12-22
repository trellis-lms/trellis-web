"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { TrailName } from "@/shared/navigation/TrailName";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";

export function AdminGovernanceDetail({ resourceId }: { resourceId: string }) {
  const t = useTranslations("adminAccess");
  const { model, inScope } = useAdminWorkspace();
  const preview = useAdminPreview();
  const organization = model.organizations.find((row) => row.id === resourceId && inScope(row.scope));
  const owner = preview.model.users.find(
    (row) => row.id === organization?.ownerId && visibleUser(row, preview.persona),
  );

  return (
    <AdminPreviewScreen
      title={organization?.name ?? t("workspace.detail")}
      description={
        organization ? t("form.scopeSummary", { scope: t(`scopes.${organization.scope}`) }) : undefined
      }
      capability={CAPABILITIES.GOVERNANCE_READ}
      missing={!organization}
    >
      {organization ? (
        <>
          <TrailName name={organization.name} />
          <dl className="rounded-card border border-border bg-surface p-5">
            <dt className="text-xs text-fg-muted">{t("workspace.owner")}</dt>
            <dd className="mt-2 text-sm">
              {owner ? (
                <Link className="text-fg-brand" href={ADMIN_ROUTES.user(owner.id)}>
                  {owner.name}
                </Link>
              ) : (
                t("workspace.restricted")
              )}
            </dd>
          </dl>
        </>
      ) : null}
    </AdminPreviewScreen>
  );
}
