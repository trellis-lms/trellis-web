"use client";

import { Pagination } from "@astryxdesign/core/Pagination";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  ADMIN_USER_FILTER_ALL,
  ADMIN_USER_SEARCH_DEBOUNCE_MS,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import { useAdminUsers } from "@/entities/identityAdmin/users/adminUsers.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { useRouter } from "@/i18n/navigation";
import type { AdminUserSummary } from "@/entities/identityAdmin/users/adminUsers.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { formatDate, formatNumber } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Search } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { AdminUserStatusBadge } from "./AdminUserStatusBadge";
import { userRowLink } from "./userRowLink";
import { useAdminUserFilters } from "./useAdminUserFilters";

const SEARCH_INPUT_TYPE = "search";
const USER_SKELETON_ROWS = 6;
const USER_ID_KEY = "id";
const TRUNCATE_CELLS = "truncate";
const MENU_ALIGNMENT = "end";
const NAME_COLUMN_MIN_WIDTH_PX = 220;
const STATUS_COLUMN_WIDTH_PX = 150;
const TYPE_COLUMN_WIDTH_PX = 140;
const CREATED_COLUMN_WIDTH_PX = 140;
const ACTIONS_COLUMN_WIDTH_PX = 56;

function UserListSkeleton() {
  return (
    <ul className="flex flex-col gap-2">
      {Array.from({ length: USER_SKELETON_ROWS }, (_, index) => (
        <li key={index}>
          <Skeleton className="h-12 w-full rounded-control" />
        </li>
      ))}
    </ul>
  );
}

export function AdminUsersPage() {
  return (
    <RequirePermission permission={PERMISSIONS.USER_READ}>
      <UserDirectory />
    </RequirePermission>
  );
}

function UserDirectory() {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { filters, isFiltered, setSearch, setStatus, setType, clear } = useAdminUserFilters();

  // The input follows every keystroke; only the URL (and so the request) waits for a pause.
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const applySearch = useDebouncedCallback(setSearch, ADMIN_USER_SEARCH_DEBOUNCE_MS);

  const users = useAdminUsers(filters);
  const pager = useCursorPages(users);
  const items = pager.items;
  const state = screenStateOf(users, { isEmpty: items?.length === 0 });

  // Every state renders the same fragment shape with the toolbar first, so React keeps the search
  // box (and its focus) mounted while the list below it loads, empties or fails.
  const toolbar = (
    <HStack gap={2} wrap="wrap" vAlign="center" hAlign="between" className="mb-4">
      <HStack gap={2} wrap="wrap" vAlign="center" className="min-w-0 flex-1">
        <div className="w-full min-w-0 sm:w-72">
          <TextInput
            label={t("list.search")}
            isLabelHidden
            size="sm"
            placeholder={t("list.searchHint")}
            type={SEARCH_INPUT_TYPE}
            startIcon={Search}
            width="100%"
            value={searchInput}
            onChange={(next) => {
              setSearchInput(next);
              applySearch(next);
            }}
          />
        </div>
        <Selector
          label={t("list.status")}
          isLabelHidden
          size="sm"
          value={filters.status ?? ADMIN_USER_FILTER_ALL}
          options={[
            { value: ADMIN_USER_FILTER_ALL, label: t("list.allStatuses") },
            ...Object.values(ADMIN_USER_STATUSES).map((value) => ({ value, label: t(`status.${value}`) })),
          ]}
          onChange={(value) => setStatus(value === ADMIN_USER_FILTER_ALL ? undefined : value)}
        />
        <Selector
          label={t("list.type")}
          isLabelHidden
          size="sm"
          value={filters.type ?? ADMIN_USER_FILTER_ALL}
          options={[
            { value: ADMIN_USER_FILTER_ALL, label: t("list.allTypes") },
            ...Object.values(ADMIN_USER_TYPES).map((value) => ({ value, label: t(`type.${value}`) })),
          ]}
          onChange={(value) => setType(value === ADMIN_USER_FILTER_ALL ? undefined : value)}
        />
        {isFiltered ? (
          <Button variant="ghost" size="sm" label={t("list.clear")} onClick={resetFilters} />
        ) : null}
      </HStack>
      {items ? (
        <Text type="supporting">{t("list.count", { count: formatNumber(items.length, locale) })}</Text>
      ) : null}
    </HStack>
  );

  const columns: TableColumn<AdminUserSummary>[] = [
    {
      key: "name",
      header: t("list.columns.name"),
      width: proportional(2, { minWidth: NAME_COLUMN_MIN_WIDTH_PX }),
      renderCell: (user) => (
        <VStack gap={0}>
          <Link href={ADMIN_ROUTES.user(user.id)}>{user.displayName}</Link>
          <Text type="supporting">{user.email ?? t("detail.noEmail")}</Text>
        </VStack>
      ),
    },
    {
      key: "status",
      header: t("list.columns.status"),
      width: pixel(STATUS_COLUMN_WIDTH_PX),
      renderCell: (user) => <AdminUserStatusBadge status={user.status} />,
    },
    {
      key: "type",
      header: t("list.columns.type"),
      width: pixel(TYPE_COLUMN_WIDTH_PX),
      renderCell: (user) => t(`type.${user.type}`),
    },
    {
      key: "createdAt",
      header: t("list.columns.created"),
      width: pixel(CREATED_COLUMN_WIDTH_PX),
      renderCell: (user) => formatDate(user.createdAt, locale),
    },
    {
      key: "actions",
      header: <VisuallyHidden>{t("list.columns.actions")}</VisuallyHidden>,
      width: pixel(ACTIONS_COLUMN_WIDTH_PX),
      align: "end",
      resizable: false,
      renderCell: (user) => (
        <MoreMenu
          size="sm"
          alignment={MENU_ALIGNMENT}
          label={t("list.rowActions", { name: user.displayName })}
          items={[
            {
              label: t("list.viewDetails"),
              onClick: () => router.push(ADMIN_ROUTES.user(user.id)),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <PageShell
      title={t("list.title")}
      description={t("list.description")}
      state={state}
      loading={
        <>
          {toolbar}
          <UserListSkeleton />
        </>
      }
      empty={
        <>
          {toolbar}
          <EmptyState
            title={isFiltered ? t("list.emptySearchTitle") : t("list.emptyTitle")}
            description={isFiltered ? t("list.emptySearchDescription") : t("list.emptyDescription")}
            actions={isFiltered ? <Button label={t("list.clear")} onClick={resetFilters} /> : undefined}
          />
        </>
      }
      error={
        <>
          {toolbar}
          <ErrorState
            title={t("list.errorTitle")}
            description={getApiErrorMessage(users.error, tAll)}
            retryLabel={tAll("common.actions.retry")}
            onRetry={() => void users.refetch()}
          />
        </>
      }
    >
      {items ? (
        <>
          {toolbar}
          <div className="overflow-hidden rounded-card border border-border">
            <Table
              data={[...items]}
              columns={columns}
              idKey={USER_ID_KEY}
              hasHover
              textOverflow={TRUNCATE_CELLS}
              plugins={{
                rowLink: userRowLink((user: AdminUserSummary) => router.push(ADMIN_ROUTES.user(user.id))),
              }}
            />
          </div>
          <div className="mt-4 flex flex-col items-center gap-2">
            {pager.totalPages > 1 ? (
              <Pagination
                size="sm"
                label={tAll("shell.pagination")}
                page={pager.page}
                totalPages={pager.totalPages}
                isDisabled={pager.isLoading}
                onChange={(page) => void pager.goTo(page)}
              />
            ) : null}
          </div>
        </>
      ) : null}
    </PageShell>
  );

  function resetFilters() {
    setSearchInput("");
    clear();
  }
}
