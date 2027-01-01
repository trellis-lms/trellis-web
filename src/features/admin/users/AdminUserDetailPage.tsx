"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan, useMe } from "@/entities/auth/auth.queries";
import { useAuthMethods } from "@/entities/appConfig/appConfig.queries";
import type { RoleGrant } from "@/entities/identityAdmin/grants/roleGrants.types";
import {
  ADMIN_USER_PROTECTIONS,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
  USER_ACTIONS,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import { useAdminUser } from "@/entities/identityAdmin/users/adminUsers.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { Link, useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { formatDateTime } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell } from "@/ui/layout/PageShell";
import { AdminUserRoles } from "./AdminUserRoles";
import { AdminUserSessions } from "./AdminUserSessions";
import { AdminUserStatusBadge } from "./AdminUserStatusBadge";
import { GrantRoleDialog, RevokeGrantDialog } from "./RoleGrantDialogs";
import { UserActionDialog, type UserActionRequest } from "./UserActionDialog";
import { SetPasswordDialog } from "./SetPasswordDialog";
import { DeleteUserDialog } from "./DeleteUserDialog";
import { EditUserDialog } from "./EditUserDialog";
import { useAccountActions } from "./useAccountActions";
import { TrailName } from "@/shared/navigation/TrailName";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { DetailSkeleton } from "@/ui/loading/SkeletonShapes";

const TABS = { OVERVIEW: "overview", ACCESS: "access", SESSIONS: "sessions" } as const;
type Tab = (typeof TABS)[keyof typeof TABS];
const TAB_QUERY = "tab";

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
    <Link href={ADMIN_ROUTES.users} className="mb-4 inline-block text-sm text-fg-brand">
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

  const asked = useSearchParams().get(TAB_QUERY);
  const [tab, setTab] = useState<Tab>(
    () => Object.values(TABS).find((item) => item === asked) ?? TABS.OVERVIEW,
  );
  const [request, setRequest] = useState<UserActionRequest | null>(null);
  const [granting, setGranting] = useState(false);
  const [settingPassword, setSettingPassword] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const actionsFor = useAccountActions();
  const me = useMe();
  const authMethods = useAuthMethods();
  const [revokingGrant, setRevokingGrant] = useState<RoleGrant | null>(null);

  const canManageUsers = can(PERMISSIONS.USER_MANAGE);
  const canManageRoles = can(PERMISSIONS.ROLE_GRANTS_MANAGE);
  const suspended = user?.status === ADMIN_USER_STATUSES.DISABLED;
  const state = screenStateOf(query);
  const { edit, remove } = user ? actionsFor(user) : { edit: undefined, remove: undefined };
  const deleted = user?.protection === ADMIN_USER_PROTECTIONS.DELETED;
  // The accounts the backend would refuse get no button: yourself, recovery and service accounts.
  const canSetPassword =
    can(PERMISSIONS.USER_SET_PASSWORD) &&
    authMethods.password &&
    Boolean(user?.email) &&
    user?.type === ADMIN_USER_TYPES.USER &&
    !user.emergencyAccount &&
    me.data !== undefined &&
    me.data.id !== user.id;

  function done() {
    setRequest(null);
    setGranting(false);
    setSettingPassword(false);
    setRevokingGrant(null);
  }

  return (
    <>
      <PageShell
        title={user?.displayName ?? t("detail.title")}
        description={user?.email}
        state={state}
        actions={
          user ? (
            <>
              {edit ? (
                <Button
                  variant="secondary"
                  label={t("actions.edit")}
                  isDisabled={Boolean(edit.blocked)}
                  tooltip={edit.blocked}
                  onClick={() => setEditing(true)}
                />
              ) : null}
              {canManageRoles && !deleted ? (
                <Button variant="secondary" label={t("actions.grant")} onClick={() => setGranting(true)} />
              ) : null}
              {canManageUsers && user.activeSessionCount > 0 ? (
                <Button
                  variant="secondary"
                  label={t("actions.revokeSessions")}
                  onClick={() => setRequest({ kind: USER_ACTIONS.REVOKE_SESSIONS })}
                />
              ) : null}
              {canSetPassword ? (
                <Button
                  variant="secondary"
                  label={t("actions.setPassword")}
                  onClick={() => setSettingPassword(true)}
                />
              ) : null}
              {canManageUsers && !deleted && user.status !== ADMIN_USER_STATUSES.PENDING_VERIFICATION ? (
                <Button
                  variant={suspended ? "primary" : "destructive"}
                  label={t(suspended ? "actions.restore" : "actions.suspend")}
                  onClick={() =>
                    setRequest({ kind: suspended ? USER_ACTIONS.RESTORE : USER_ACTIONS.SUSPEND })
                  }
                />
              ) : null}
              {remove ? (
                <Button
                  variant="destructive"
                  label={t("actions.delete")}
                  isDisabled={Boolean(remove.blocked)}
                  tooltip={remove.blocked}
                  onClick={() => setDeleting(true)}
                />
              ) : null}
            </>
          ) : undefined
        }
        loading={
          <LoadingRegion>
            <DetailSkeleton />
          </LoadingRegion>
        }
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
            <TrailName name={user.displayName} />
            <BackLink />
            <div className="flex flex-wrap items-center gap-3">
              <AdminUserStatusBadge status={user.status} />
              <span className="text-sm text-fg-muted">{t(`type.${user.type}`)}</span>
            </div>
            {remove?.blocked ? <p className="text-sm text-fg-muted">{remove.blocked}</p> : null}
            {suspended && !deleted ? (
              <p className="rounded-control bg-warning-subtle p-3 text-sm text-fg">
                {t("detail.suspendedNote")}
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
      {user && settingPassword ? (
        <SetPasswordDialog user={user} onClose={() => setSettingPassword(false)} onDone={done} />
      ) : null}
      {user && editing ? (
        <EditUserDialog
          userId={user.id}
          onClose={() => setEditing(false)}
          onOpenRoles={() => {
            setEditing(false);
            setTab(TABS.ACCESS);
          }}
        />
      ) : null}
      {user && deleting ? (
        <DeleteUserDialog
          user={user}
          onClose={() => setDeleting(false)}
          onDeleted={() => router.push(ADMIN_ROUTES.users)}
        />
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
