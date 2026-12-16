"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import type { RoleGrant } from "@/entities/identityAdmin/grants/roleGrants.types";
import { ADMIN_USER_STATUSES, USER_ACTIONS } from "@/entities/identityAdmin/users/adminUsers.constants";
import { useAdminUser } from "@/entities/identityAdmin/users/adminUsers.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell } from "@/ui/layout/PageShell";
import { AdminUserRoles } from "./AdminUserRoles";
import { AdminUserSessions } from "./AdminUserSessions";
import { AdminUserStatusBadge } from "./AdminUserStatusBadge";
import { GrantRoleDialog, RevokeGrantDialog } from "./RoleGrantDialogs";
import { UserActionDialog, type UserActionRequest } from "./UserActionDialog";

const TABS = { OVERVIEW: "overview", ACCESS: "access", SESSIONS: "sessions" } as const;
type Tab = (typeof TABS)[keyof typeof TABS];

export function AdminUserDetailPage({ userId }: { userId: string }) {
  return (
    <RequirePermission permission={PERMISSIONS.USER_READ}>
      <UserDetail userId={userId} />
    </RequirePermission>
  );
}

function BackLink() {
  const t = useTranslations("adminAccess.userDirectory.detail");
  return (
    <Link href={ADMIN_PREVIEW_ROUTES.users} className="mb-4 inline-block text-sm text-fg-brand">
      {t("back")}
    </Link>
  );
}

function UserDetail({ userId }: { userId: string }) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const locale = useLocale();
  const { can } = useCan();
  const query = useAdminUser(userId);
  const user = query.data;
  const panelPrefix = useId();

  const [tab, setTab] = useState<Tab>(TABS.OVERVIEW);
  const [request, setRequest] = useState<UserActionRequest | null>(null);
  const [granting, setGranting] = useState(false);
  const [revokingGrant, setRevokingGrant] = useState<RoleGrant | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const canManageUsers = can(PERMISSIONS.USER_MANAGE);
  const canManageRoles = can(PERMISSIONS.ROLE_GRANTS_MANAGE);
  const suspended = user?.status === ADMIN_USER_STATUSES.DISABLED;
  const state = screenStateOf(query);

  function done(message: string) {
    setNotice(message);
    setRequest(null);
    setGranting(false);
    setRevokingGrant(null);
  }

  return (
    <>
      <PageShell
        className="lg:max-w-none"
        title={user?.displayName ?? t("detail.title")}
        description={user?.email}
        state={state}
        actions={
          user ? (
            <>
              {canManageRoles ? (
                <Button variant="secondary" label={t("actions.grant")} onClick={() => setGranting(true)} />
              ) : null}
              {canManageUsers && user.activeSessionCount > 0 ? (
                <Button
                  variant="secondary"
                  label={t("actions.revokeSessions")}
                  onClick={() => setRequest({ kind: USER_ACTIONS.REVOKE_SESSIONS })}
                />
              ) : null}
              {canManageUsers && user.status !== ADMIN_USER_STATUSES.PENDING_VERIFICATION ? (
                <Button
                  variant={suspended ? "primary" : "destructive"}
                  label={t(suspended ? "actions.restore" : "actions.suspend")}
                  onClick={() =>
                    setRequest({ kind: suspended ? USER_ACTIONS.RESTORE : USER_ACTIONS.SUSPEND })
                  }
                />
              ) : null}
            </>
          ) : undefined
        }
        loading={<Skeleton className="h-64 w-full rounded-card" />}
        error={
          <>
            <BackLink />
            <ErrorState
              title={t("detail.errorTitle")}
              description={getApiErrorMessage(query.error, tAll)}
              retryLabel={tAll("common.actions.retry")}
              onRetry={() => void query.refetch()}
            />
          </>
        }
        notFound={
          <>
            <BackLink />
            <EmptyState title={t("detail.notFoundTitle")} description={t("detail.notFoundDescription")} />
          </>
        }
      >
        {user ? (
          <div className="flex flex-col gap-6">
            <BackLink />
            <div className="flex flex-wrap items-center gap-3">
              <AdminUserStatusBadge status={user.status} />
              <span className="text-sm text-fg-muted">{t(`type.${user.type}`)}</span>
              <span className="font-mono text-xs text-fg-muted">
                {t("detail.identifier", { id: user.id })}
              </span>
            </div>
            {suspended ? (
              <p className="rounded-control bg-warning-subtle p-3 text-sm text-fg">
                {t("detail.suspendedNote")}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="rounded-control bg-success-subtle p-3 text-sm text-success">
                {notice}
              </p>
            ) : null}
            <TabList
              value={tab}
              onChange={(value) => {
                const next = Object.values(TABS).find((item) => item === value);
                if (next) setTab(next);
              }}
              role="tablist"
              aria-label={t("detail.sections")}
              hasDivider
            >
              {Object.values(TABS).map((value) => (
                <Tab
                  key={value}
                  id={`${panelPrefix}-tab-${value}`}
                  value={value}
                  label={t(`detail.tabs.${value}`)}
                  panelId={`${panelPrefix}-${value}`}
                />
              ))}
            </TabList>
            <section
              role="tabpanel"
              id={`${panelPrefix}-${tab}`}
              aria-labelledby={`${panelPrefix}-tab-${tab}`}
              tabIndex={0}
              className="min-w-0"
            >
              {tab === TABS.OVERVIEW ? (
                <div className="grid gap-6 xl:grid-cols-2">
                  <section className="min-w-0 rounded-card border border-border bg-surface p-5">
                    <h2 className="text-base font-semibold">{t("detail.profile")}</h2>
                    <dl className="mt-5 grid gap-4 text-sm">
                      <div>
                        <dt className="text-fg-muted">{t("detail.email")}</dt>
                        <dd className="mt-1 break-all">{user.email ?? t("detail.noEmail")}</dd>
                      </div>
                      <div>
                        <dt className="text-fg-muted">{t("detail.emailVerified")}</dt>
                        <dd className="mt-1">
                          {user.emailVerifiedAt
                            ? formatDateTime(user.emailVerifiedAt, locale)
                            : t("detail.notVerified")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-fg-muted">{t("detail.created")}</dt>
                        <dd className="mt-1">{formatDateTime(user.createdAt, locale)}</dd>
                      </div>
                      <div>
                        <dt className="text-fg-muted">{t("detail.updated")}</dt>
                        <dd className="mt-1">{formatDateTime(user.updatedAt, locale)}</dd>
                      </div>
                    </dl>
                  </section>
                  <section className="min-w-0 rounded-card border border-border bg-surface p-5">
                    <h2 className="text-base font-semibold">{t("detail.security")}</h2>
                    <dl className="mt-5 grid gap-4 text-sm">
                      <div>
                        <dt className="text-fg-muted">{t("detail.lastSignIn")}</dt>
                        <dd className="mt-1">
                          {user.lastSignInAt ? formatDateTime(user.lastSignInAt, locale) : t("detail.never")}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-4 text-sm text-fg-muted">
                      {t("detail.activeSessions", { count: user.activeSessionCount })}
                    </p>
                    <p className="mt-3 text-sm text-fg-muted">
                      {t("detail.roleSummary", { count: user.globalRoles.length })}
                    </p>
                    <p className="mt-4 text-xs text-fg-muted">{t("detail.noSecrets")}</p>
                  </section>
                </div>
              ) : null}
              {tab === TABS.ACCESS ? <AdminUserRoles user={user} onRevoke={setRevokingGrant} /> : null}
              {tab === TABS.SESSIONS ? (
                <AdminUserSessions
                  user={user}
                  onRevoke={(sessionId) => setRequest({ kind: USER_ACTIONS.REVOKE_SESSION, sessionId })}
                />
              ) : null}
            </section>
          </div>
        ) : null}
      </PageShell>
      {user && request ? (
        <UserActionDialog user={user} request={request} onClose={() => setRequest(null)} onDone={done} />
      ) : null}
      {user && granting ? (
        <GrantRoleDialog user={user} onClose={() => setGranting(false)} onDone={done} />
      ) : null}
      {revokingGrant ? (
        <RevokeGrantDialog grant={revokingGrant} onClose={() => setRevokingGrant(null)} onDone={done} />
      ) : null}
    </>
  );
}
