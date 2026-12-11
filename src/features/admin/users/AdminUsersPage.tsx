"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Plus, Search } from "@/ui/icons/lucide";
import { Link } from "@/i18n/navigation";
import {
  ACCOUNT_STATES,
  CAPABILITIES,
  COMMANDS,
  FILTER_ALL,
  PREVIEW_PAGE_SIZE,
  ROW_ID_KEY,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { activeGrant, visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { AdminUser, PreviewCommand } from "@/entities/identityAdmin/identityAdmin.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDate, formatNumber } from "@/shared/lib/format";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { AdminStatus } from "../shared/preview/AdminStatus";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { AccessActionDialog } from "../shared/access/AccessActionDialog";
import { previewCommand } from "../shared/access/adminPreview.commands";

export function AdminUsersPage() {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model, persona, can } = useAdminPreview();
  const { inScope } = useAdminWorkspace();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>(FILTER_ALL);
  const [limit, setLimit] = useState(PREVIEW_PAGE_SIZE);
  const [action, setAction] = useState<PreviewCommand | null>(null);
  const users = model.users.filter((user) => visibleUser(user, persona) && inScope(user.scope));
  const matching = users.filter(
    (user) =>
      (status === FILTER_ALL || user.state === status) &&
      `${user.name} ${user.email}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const sorted = [...matching].sort((left, right) => left.name.localeCompare(right.name, locale));
  const columns: TableColumn<AdminUser>[] = [
    {
      key: "name",
      header: t("fields.user"),
      width: proportional(3),
      renderCell: (user) => (
        <div className="flex flex-col gap-1">
          <Link href={ADMIN_PREVIEW_ROUTES.user(user.id)} className="font-medium text-fg-brand">
            {user.name}
          </Link>
          <span className="text-xs text-fg-muted">{user.email}</span>
        </div>
      ),
    },
    { key: "state", header: t("fields.state"), renderCell: (user) => <AdminStatus state={user.state} /> },
    { key: "scope", header: t("fields.scope"), renderCell: (user) => t(`scopes.${user.scope}`) },
    {
      key: "createdAt",
      header: t("fields.created"),
      width: proportional(1),
      renderCell: (user) => formatDate(user.createdAt, locale),
    },
    {
      key: "id",
      header: t("fields.roles"),
      width: proportional(2),
      renderCell: (user) =>
        model.grants
          .filter((grant) => grant.userId === user.id && activeGrant(grant))
          .map((grant) => t(`roles.${grant.role}.name`))
          .join(t("common.separator")) || t("common.none"),
    },
  ];

  return (
    <>
      <AdminPreviewScreen
        title={t("users.title")}
        description={t("users.description")}
        capability={CAPABILITIES.USERS_READ}
        actions={
          can(CAPABILITIES.USERS_WRITE) ? (
            <>
              <Button
                label={t("actions.create")}
                onClick={() => setAction(previewCommand(COMMANDS.CREATE))}
              />
              <Button
                variant="primary"
                label={t("actions.invite")}
                icon={<Icon icon={Plus} size="sm" />}
                onClick={() =>
                  setAction(
                    previewCommand(COMMANDS.INVITE, {
                      role: can(CAPABILITIES.ACCESS_WRITE) ? previewCommand(COMMANDS.INVITE).role : null,
                    }),
                  )
                }
              />
            </>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-3 gap-4 border-b border-border pb-6">
            {[ACCOUNT_STATES.ACTIVE, ACCOUNT_STATES.INVITED, ACCOUNT_STATES.SUSPENDED].map((state) => (
              <div key={state}>
                <dt className="text-xs text-fg-muted">{t(`accountStates.${state}`)}</dt>
                <dd className="mt-2 text-2xl font-semibold text-fg">
                  {formatNumber(users.filter((user) => user.state === state).length, locale)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput
              label={t("users.search")}
              placeholder={t("users.searchHint")}
              value={search}
              onChange={(value) => {
                setSearch(value);
                setLimit(PREVIEW_PAGE_SIZE);
              }}
              startIcon={Search}
            />
            <Selector
              label={t("fields.state")}
              value={status}
              options={[
                { value: FILTER_ALL, label: t("common.all") },
                ...Object.values(ACCOUNT_STATES).map((value) => ({
                  value,
                  label: t(`accountStates.${value}`),
                })),
              ]}
              onChange={(value) => {
                setStatus(value);
                setLimit(PREVIEW_PAGE_SIZE);
              }}
            />
          </div>
          {matching.length ? (
            <div className="min-w-0 rounded-control border border-border bg-surface">
              <Table data={sorted.slice(0, limit)} columns={columns} idKey={ROW_ID_KEY} hasHover />
            </div>
          ) : (
            <EmptyState
              title={t("states.empty")}
              description={t("users.clearHint")}
              actions={
                <Button
                  label={t("actions.clear")}
                  onClick={() => {
                    setSearch("");
                    setStatus(FILTER_ALL);
                  }}
                />
              }
            />
          )}
          {matching.length > limit ? (
            <Button
              label={t("actions.loadMore")}
              onClick={() => setLimit((current) => current + PREVIEW_PAGE_SIZE)}
            />
          ) : null}
          <p className="text-xs text-fg-muted">
            {t("users.count", { count: Math.min(limit, matching.length) })}
          </p>
        </div>
      </AdminPreviewScreen>
      {action ? <AccessActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
