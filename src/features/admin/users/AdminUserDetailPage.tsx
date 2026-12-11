"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import {
  ACCOUNT_STATES,
  CAPABILITIES,
  COMMANDS,
  ROW_ID_KEY,
  USER_TABS,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { activeGrant, visibleScope, visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { AdminSession, PreviewCommand } from "@/entities/identityAdmin/identityAdmin.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { AdminStatus } from "../shared/preview/AdminStatus";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { AccessActionDialog } from "../shared/access/AccessActionDialog";
import { GrantTable } from "../shared/access/GrantTable";
import { previewCommand } from "../shared/access/adminPreview.commands";

type UserTab = (typeof USER_TABS)[keyof typeof USER_TABS];

export function AdminUserDetailPage({ userId }: { userId: string }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model, persona, can } = useAdminPreview();
  const [tab, setTab] = useState<UserTab>(USER_TABS.OVERVIEW);
  const [action, setAction] = useState<PreviewCommand | null>(null);
  const panelPrefix = useId();
  const user = model.users.find((item) => item.id === userId && visibleUser(item, persona));
  const grants = model.grants.filter(
    (grant) => grant.userId === userId && visibleScope(grant.scope, persona),
  );
  const sessions = model.sessions.filter((session) => session.userId === userId);
  const activity = model.audit.filter(
    (entry) => entry.userId === userId && visibleScope(entry.scope, persona),
  );
  const allowedTabs = Object.values(USER_TABS).filter((value) => {
    if (value === USER_TABS.ACCESS) {
      return can(CAPABILITIES.ACCESS_READ);
    }
    if (value === USER_TABS.ACTIVITY) {
      return can(CAPABILITIES.AUDIT_READ);
    }
    return true;
  });
  const selectedTab = allowedTabs.includes(tab) ? tab : USER_TABS.OVERVIEW;
  const sessionColumns: TableColumn<AdminSession>[] = [
    { key: "device", header: t("sessions.device"), width: proportional(2) },
    {
      key: "lastActiveAt",
      header: t("sessions.lastActive"),
      width: proportional(1),
      renderCell: (session) => formatDateTime(session.lastActiveAt, locale),
    },
    {
      key: "revoked",
      header: t("fields.state"),
      width: proportional(1),
      renderCell: (session) => t(session.revoked ? "sessions.revoked" : "sessions.active"),
    },
    {
      key: "id",
      header: t("fields.actions"),
      width: proportional(1),
      renderCell: (session) =>
        !session.revoked && can(CAPABILITIES.USERS_WRITE) && user ? (
          <Button
            size="sm"
            variant="ghost"
            label={t("actions.revokeSession")}
            onClick={() =>
              setAction(
                previewCommand(COMMANDS.REVOKE_SESSION, { userId, sessionId: session.id, scope: user.scope }),
              )
            }
          />
        ) : null,
    },
  ];

  return (
    <>
      <AdminPreviewScreen
        title={user?.name ?? t("users.detail")}
        description={user?.email}
        capability={CAPABILITIES.USERS_READ}
        missing={!user}
        actions={
          user ? (
            <>
              {can(CAPABILITIES.ACCESS_WRITE) ? (
                <Button
                  variant="primary"
                  label={t("actions.grant")}
                  onClick={() => setAction(previewCommand(COMMANDS.GRANT, { userId, scope: user.scope }))}
                />
              ) : null}
              {can(CAPABILITIES.USERS_WRITE) && user.state !== ACCOUNT_STATES.INVITED ? (
                <Button
                  variant={user.state === ACCOUNT_STATES.ACTIVE ? "destructive" : "secondary"}
                  label={t(user.state === ACCOUNT_STATES.ACTIVE ? "actions.suspend" : "actions.restore")}
                  onClick={() =>
                    setAction(
                      previewCommand(
                        user.state === ACCOUNT_STATES.ACTIVE ? COMMANDS.SUSPEND : COMMANDS.RESTORE,
                        { userId, scope: user.scope },
                      ),
                    )
                  }
                />
              ) : null}
            </>
          ) : undefined
        }
      >
        {user ? (
          <div className="flex flex-col gap-6">
            <Link href={ADMIN_PREVIEW_ROUTES.users} className="text-sm text-fg-brand">
              {t("users.back")}
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <AdminStatus state={user.state} />
              <span className="text-sm text-fg-muted">{t(`scopes.${user.scope}`)}</span>
              <AdminTechnicalDetails>
                <span className="font-mono text-xs text-fg-muted">
                  {t("users.identifier", { id: user.id })}
                </span>
              </AdminTechnicalDetails>
            </div>
            <TabList
              value={selectedTab}
              onChange={(value) => {
                const next = allowedTabs.find((item) => item === value);
                if (next) {
                  setTab(next);
                }
              }}
              role="tablist"
              aria-label={t("users.sections")}
              hasDivider
            >
              {allowedTabs.map((value) => (
                <Tab
                  key={value}
                  id={`${panelPrefix}-tab-${value}`}
                  value={value}
                  label={t(`tabs.${value}`)}
                  panelId={`${panelPrefix}-${value}`}
                />
              ))}
            </TabList>
            <section
              role="tabpanel"
              id={`${panelPrefix}-${selectedTab}`}
              aria-labelledby={`${panelPrefix}-tab-${selectedTab}`}
              tabIndex={0}
              className="min-w-0"
            >
              {selectedTab === USER_TABS.OVERVIEW ? (
                <div className="grid gap-6 xl:grid-cols-2">
                  <section className="rounded-card border border-border bg-surface p-5">
                    <h2 className="text-base font-semibold">{t("users.profile")}</h2>
                    <dl className="mt-5 grid gap-4 text-sm">
                      <div>
                        <dt className="text-fg-muted">{t("fields.email")}</dt>
                        <dd className="mt-1 break-all">{user.email}</dd>
                      </div>
                      <div>
                        <dt className="text-fg-muted">{t("fields.created")}</dt>
                        <dd className="mt-1">{formatDateTime(user.createdAt, locale)}</dd>
                      </div>
                      <div>
                        <dt className="text-fg-muted">{t("users.activation")}</dt>
                        <dd className="mt-1">
                          {t(
                            user.state === ACCOUNT_STATES.INVITED
                              ? "users.pendingActivation"
                              : "users.activationComplete",
                          )}
                        </dd>
                      </div>
                    </dl>
                  </section>
                  <section className="rounded-card border border-border bg-surface p-5">
                    <h2 className="text-base font-semibold">{t("users.security")}</h2>
                    <p className="mt-4 text-sm text-fg-muted">
                      {t("users.securitySummary", {
                        count: sessions.filter((session) => !session.revoked).length,
                      })}
                    </p>
                    <p className="mt-3 text-sm text-fg-muted">
                      {t("users.roleSummary", { count: grants.filter(activeGrant).length })}
                    </p>
                    <p className="mt-4 text-xs text-fg-muted">{t("users.noSecrets")}</p>
                  </section>
                </div>
              ) : null}
              {selectedTab === USER_TABS.ACCESS ? (
                <div className="flex flex-col gap-4">
                  <p className="text-sm text-fg-muted">{t("access.scopeNote")}</p>
                  {grants.length ? (
                    <GrantTable grants={grants} onAction={setAction} />
                  ) : (
                    <EmptyState title={t("access.noGrants")} description={t("access.noGrantsHint")} />
                  )}
                </div>
              ) : null}
              {selectedTab === USER_TABS.SESSIONS ? (
                sessions.length ? (
                  <div className="rounded-control border border-border bg-surface">
                    <Table data={sessions} columns={sessionColumns} idKey={ROW_ID_KEY} />
                  </div>
                ) : (
                  <EmptyState title={t("sessions.empty")} description={t("sessions.emptyHint")} />
                )
              ) : null}
              {selectedTab === USER_TABS.ACTIVITY ? (
                activity.length ? (
                  <ol className="divide-y divide-border rounded-control border border-border bg-surface">
                    {activity.map((entry) => (
                      <li key={entry.id} className="flex flex-col gap-2 p-4">
                        <div className="flex flex-wrap justify-between gap-2">
                          <strong className="text-sm font-medium">{t(`actions.${entry.kind}`)}</strong>
                          <time className="text-xs text-fg-muted" dateTime={entry.at}>
                            {formatDateTime(entry.at, locale)}
                          </time>
                        </div>
                        <p className="text-sm">{entry.reason}</p>
                        <p className="text-xs text-fg-muted">
                          {t("activity.actor", { scope: t(`scopes.${entry.scope}`) })}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <EmptyState title={t("activity.empty")} description={t("activity.emptyHint")} />
                )
              ) : null}
            </section>
          </div>
        ) : null}
      </AdminPreviewScreen>
      {action ? <AccessActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
