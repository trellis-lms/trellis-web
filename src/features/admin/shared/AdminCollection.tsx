"use client";

import { useState, type ReactNode } from "react";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { useTranslations } from "next-intl";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Pagination } from "@astryxdesign/core/Pagination";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FILTER_ALL, PREVIEW_PAGE_SIZE, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_SCOPES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import type { Capability } from "@/entities/identityAdmin/identityAdmin.types";
import { AdminPreviewScreen } from "./preview/AdminPreviewScreen";
import { AdminFilterBar } from "./filters/AdminFilterBar";
import { applyAdminFilters, type AdminFilterField, type AdminFilterValues } from "./filters/adminFilters";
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
  filterFields = [],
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
  /** Declared filters (module, status, time, ...), applied before the search box. */
  filterFields?: readonly AdminFilterField<T>[];
}) {
  const t = useTranslations("adminAccess"),
    tShell = useTranslations("shell");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(FIRST_PAGE);
  const [filterValues, setFilterValues] = useState<AdminFilterValues>({});
  const matching = applyAdminFilters(rows, filterFields, filterValues).filter((row) =>
    searchText(row).toLowerCase().includes(query.trim().toLowerCase()),
  );
  // Rows can shrink under the reader (a scope filter, an action): stay on a page that exists.
  const current = Math.min(page, Math.max(FIRST_PAGE, Math.ceil(matching.length / PREVIEW_PAGE_SIZE) - 1));
  const visible = matching.slice(current * PREVIEW_PAGE_SIZE, (current + 1) * PREVIEW_PAGE_SIZE);
  return (
    <AdminPreviewScreen title={title} description={description} capability={capability} actions={actions}>
      <div className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput
            label={t("workspace.search")}
            value={query}
            onChange={(value) => {
              setQuery(value);
              setPage(FIRST_PAGE);
            }}
          />
          <WorkspaceScopeFilter />
        </div>
        {filterFields.length ? (
          <AdminFilterBar
            fields={filterFields}
            rows={rows}
            values={filterValues}
            onChange={(key, value) => {
              setFilterValues({ ...filterValues, [key]: value });
              setPage(FIRST_PAGE);
            }}
            onClear={() => {
              setFilterValues({});
              setPage(FIRST_PAGE);
            }}
          />
        ) : null}
        {filters}
        {children}
        {matching.length ? (
          <>
            {renderMobileRow ? (
              <ul className="divide-y divide-border rounded-control border border-border bg-surface md:hidden">
                {visible.map((row) => (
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
              <Table data={visible} columns={columns} idKey={ROW_ID_KEY} hasHover />
            </div>
          </>
        ) : (
          <EmptyState title={t("states.empty")} description={t("users.clearHint")} />
        )}
        {matching.length > PREVIEW_PAGE_SIZE ? (
          <Pagination
            size="sm"
            label={tShell("pagination")}
            page={current + FIRST_URL_PAGE}
            pageSize={PREVIEW_PAGE_SIZE}
            totalItems={matching.length}
            onChange={(next) => setPage(next - FIRST_URL_PAGE)}
          />
        ) : null}
      </div>
    </AdminPreviewScreen>
  );
}
