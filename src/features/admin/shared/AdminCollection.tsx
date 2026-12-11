"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FILTER_ALL, PREVIEW_PAGE_SIZE, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_SCOPES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import type { Capability } from "@/entities/identityAdmin/identityAdmin.types";
import { AdminPreviewScreen } from "./preview/AdminPreviewScreen";
import { useAdminPreview } from "./providers/AdminPreviewProvider";
import { useAdminWorkspace } from "./providers/AdminWorkspaceProvider";

export function WorkspaceScopeFilter() {
  const t = useTranslations("adminAccess");
  const workspace = useAdminWorkspace();
  const { persona } = useAdminPreview();
  return (
    <Selector
      label={t("fields.scope")}
      value={workspace.scope}
      options={[
        { value: FILTER_ALL, label: t("workspace.allScopes") },
        ...ADMIN_SCOPES.filter((scope) => visibleScope(scope, persona)).map((value) => ({
          value,
          label: t(`scopes.${value}`),
        })),
      ]}
      onChange={workspace.setScope}
    />
  );
}

export function AdminCollection<T extends Record<string, unknown>>({
  title,
  description,
  capability,
  rows,
  columns,
  searchText,
  actions,
  filters,
  children,
  renderMobileRow,
}: {
  title: string;
  description: string;
  capability: Capability;
  rows: T[];
  columns: TableColumn<T>[];
  searchText: (row: T) => string;
  actions?: ReactNode;
  filters?: ReactNode;
  children?: ReactNode;
  renderMobileRow?: (row: T) => ReactNode;
}) {
  const t = useTranslations("adminAccess");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PREVIEW_PAGE_SIZE);
  const matching = rows.filter((row) => searchText(row).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <AdminPreviewScreen title={title} description={description} capability={capability} actions={actions}>
      <div className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput
            label={t("workspace.search")}
            value={query}
            onChange={(value) => {
              setQuery(value);
              setLimit(PREVIEW_PAGE_SIZE);
            }}
          />
          <WorkspaceScopeFilter />
        </div>
        {filters}
        {children}
        {matching.length ? (
          <>
            {renderMobileRow ? (
              <ul className="divide-y divide-border rounded-control border border-border bg-surface md:hidden">
                {matching.slice(0, limit).map((row) => (
                  <li key={String(row[ROW_ID_KEY])} className="min-w-0 p-4">
                    {renderMobileRow(row)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div
              className={
                renderMobileRow
                  ? "hidden min-w-0 rounded-control border border-border bg-surface md:block"
                  : "min-w-0 rounded-control border border-border bg-surface"
              }
            >
              <Table data={matching.slice(0, limit)} columns={columns} idKey={ROW_ID_KEY} hasHover />
            </div>
          </>
        ) : (
          <EmptyState title={t("states.empty")} description={t("users.clearHint")} />
        )}
        {matching.length > limit ? (
          <Button
            label={t("workspace.loadMore")}
            onClick={() => setLimit((current) => current + PREVIEW_PAGE_SIZE)}
          />
        ) : null}
      </div>
    </AdminPreviewScreen>
  );
}
