"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { GLOBAL_SCOPE } from "@/entities/identityAdmin/grants/roleGrants.constants";
import { useRoleGrants } from "@/entities/identityAdmin/grants/roleGrants.queries";
import type { RoleGrant } from "@/entities/identityAdmin/grants/roleGrants.types";
import type { AdminUserDetail } from "@/entities/identityAdmin/users/adminUsers.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { formatDateTime } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { useRoleLabel } from "./useRoleLabel";

type Props = {
  user: AdminUserDetail;
  onRevoke: (grant: RoleGrant) => void;
};

/**
 * The roles of one account. Listing grants (with the scope, expiry and a remove button) needs
 * `platform.role-grants:manage`; an account that may only read users sees the role names the
 * directory already carries.
 */
export function AdminUserRoles({ user, onRevoke }: Props) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const locale = useLocale();
  const roleLabel = useRoleLabel();
  const { can } = useCan();
  const canManage = can(PERMISSIONS.ROLE_GRANTS_MANAGE);
  const grants = useRoleGrants({ subjectType: user.type, subjectId: user.id }, canManage);
  const items = grants.data?.pages.flatMap((page) => page.items);

  if (!canManage) {
    return user.globalRoles.length ? (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-fg-muted">{t("roles.readOnly")}</p>
        <ul className="flex flex-wrap gap-2">
          {user.globalRoles.map((role) => (
            <li key={role} className="rounded-control bg-surface-sunken px-3 py-1 text-sm text-fg">
              {roleLabel(role)}
            </li>
          ))}
        </ul>
      </div>
    ) : (
      <EmptyState title={t("roles.emptyTitle")} description={t("roles.emptyDescription")} />
    );
  }
  if (grants.isPending) {
    return (
      <div aria-busy className="flex flex-col gap-3">
        <Skeleton className="h-16 w-full rounded-card" />
        <Skeleton className="h-16 w-full rounded-card" />
      </div>
    );
  }
  if (grants.isError) {
    return (
      <ErrorState
        title={t("roles.errorTitle")}
        description={getApiErrorMessage(grants.error, tAll)}
        retryLabel={tAll("common.actions.retry")}
        onRetry={() => void grants.refetch()}
      />
    );
  }
  if (!items?.length) {
    return <EmptyState title={t("roles.emptyTitle")} description={t("roles.emptyDescription")} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">{t("roles.description")}</p>
      <ul className="flex flex-col gap-3">
        {items.map((grant) => (
          <li
            key={grant.id}
            className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-medium break-words text-fg">{roleLabel(grant.role)}</p>
              <p className="text-xs break-all text-fg-muted">
                {t("roles.scope", {
                  scope:
                    grant.scopeType === GLOBAL_SCOPE.TYPE && grant.scopeId === GLOBAL_SCOPE.ID
                      ? t("roles.globalScope")
                      : `${grant.scopeType}:${grant.scopeId}`,
                })}
              </p>
              <p className="text-xs text-fg-muted">
                {t("roles.grantedAt", { date: formatDateTime(grant.grantedAt, locale) })}
                {grant.expiresAt
                  ? ` · ${t("roles.expiresAt", { date: formatDateTime(grant.expiresAt, locale) })}`
                  : null}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              label={t("actions.revokeGrant")}
              onClick={() => onRevoke(grant)}
            />
          </li>
        ))}
      </ul>
      {grants.hasNextPage ? (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            size="sm"
            isLoading={grants.isFetchingNextPage}
            onClick={() => void grants.fetchNextPage()}
            label={t("roles.loadMore")}
          />
        </div>
      ) : null}
    </div>
  );
}
