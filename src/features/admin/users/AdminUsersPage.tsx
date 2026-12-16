"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  ADMIN_USER_FILTER_ALL,
  ADMIN_USER_PAGE_SIZE,
  ADMIN_USER_SEARCH_DEBOUNCE_MS,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import { useAdminUsers } from "@/entities/identityAdmin/users/adminUsers.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { formatDate, formatNumber } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Search } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { AdminUserStatusBadge } from "./AdminUserStatusBadge";
import { useAdminUserFilters } from "./useAdminUserFilters";

const SEARCH_INPUT_TYPE = "search";

function UserListSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {Array.from({ length: ADMIN_USER_PAGE_SIZE / 4 }, (_, index) => (
        <li key={index}>
          <Skeleton className="h-16 w-full rounded-card" />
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
  const { filters, isFiltered, setSearch, setStatus, setType, clear } = useAdminUserFilters();

  // The input follows every keystroke; only the URL (and so the request) waits for a pause.
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const applySearch = useDebouncedCallback(setSearch, ADMIN_USER_SEARCH_DEBOUNCE_MS);

  const users = useAdminUsers(filters);
  const items = users.data?.pages.flatMap((page) => page.items);
  const state = screenStateOf(users, { isEmpty: items?.length === 0 });

  // Every state renders the same fragment shape with the toolbar first, so React keeps the search
  // box (and its focus) mounted while the list below it loads, empties or fails.
  const toolbar = (
    <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
      <TextInput
        label={t("list.search")}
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
      <Selector
        label={t("list.status")}
        width="100%"
        value={filters.status ?? ADMIN_USER_FILTER_ALL}
        options={[
          { value: ADMIN_USER_FILTER_ALL, label: t("list.allStatuses") },
          ...Object.values(ADMIN_USER_STATUSES).map((value) => ({ value, label: t(`status.${value}`) })),
        ]}
        onChange={(value) => setStatus(value === ADMIN_USER_FILTER_ALL ? undefined : value)}
      />
      <Selector
        label={t("list.type")}
        width="100%"
        value={filters.type ?? ADMIN_USER_FILTER_ALL}
        options={[
          { value: ADMIN_USER_FILTER_ALL, label: t("list.allTypes") },
          ...Object.values(ADMIN_USER_TYPES).map((value) => ({ value, label: t(`type.${value}`) })),
        ]}
        onChange={(value) => setType(value === ADMIN_USER_FILTER_ALL ? undefined : value)}
      />
    </div>
  );

  return (
    <PageShell
      className="lg:max-w-none"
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
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-3">
              {items.map((user) => (
                <li key={user.id}>
                  <Link
                    href={ADMIN_PREVIEW_ROUTES.user(user.id)}
                    className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 transition-colors hover:bg-surface-hover sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="truncate font-medium text-fg">{user.displayName}</span>
                      <span className="truncate text-sm text-fg-muted">
                        {user.email ?? t("detail.noEmail")}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-wrap items-center gap-3 text-sm text-fg-muted">
                      <AdminUserStatusBadge status={user.status} />
                      <span>{t(`type.${user.type}`)}</span>
                      <time dateTime={user.createdAt}>
                        {t("list.created", { date: formatDate(user.createdAt, locale) })}
                      </time>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center gap-2">
              {users.hasNextPage ? (
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={users.isFetchingNextPage}
                  onClick={() => void users.fetchNextPage()}
                  label={t("list.loadMore")}
                />
              ) : (
                <p className="text-sm text-fg-muted">{t("list.endOfList")}</p>
              )}
              <p className="text-xs text-fg-muted">
                {t("list.count", { count: formatNumber(items.length, locale) })}
              </p>
            </div>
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
