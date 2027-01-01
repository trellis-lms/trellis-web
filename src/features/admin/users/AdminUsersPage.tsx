"use client";

import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { GRANTABLE_ROLES } from "@/entities/identityAdmin/grants/roleGrants.constants";
import {
  ADMIN_USER_SEARCH_DEBOUNCE_MS,
  ADMIN_USER_TYPES,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import { useAdminUsers } from "@/entities/identityAdmin/users/adminUsers.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { useRouter } from "@/i18n/navigation";
import type { AdminUserListItem } from "@/entities/identityAdmin/users/adminUsers.types";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { formatDate, formatNumber, formatTimeAgo } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Search } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { FilterDialog } from "@/ui/filters/FilterDialog";
import { AdminUserFilterFields } from "./AdminUserFilterFields";
import { AdminUserStatusBadge } from "./AdminUserStatusBadge";
import { DeleteUserDialog } from "./DeleteUserDialog";
import { EditUserDialog } from "./EditUserDialog";
import { useAccountActions } from "./useAccountActions";
import { userRowLink } from "./userRowLink";
import { useAdminUserFilters } from "./useAdminUserFilters";
import { CursorPager } from "@/shared/pagination/CursorPager";

const SEARCH_INPUT_TYPE = "search";
const USER_SKELETON_ROWS = 6;
const USER_ID_KEY = "id";
const ACCESS_COLUMNS = { ROLES: "roles", SIGNED_IN: "signedIn" } as const;
const TRUNCATE_CELLS = "truncate";
const MENU_ALIGNMENT = "end";
const NAME_COLUMN_MIN_WIDTH_PX = 220;
const STATUS_COLUMN_WIDTH_PX = 150;
const ROLES_COLUMN_WIDTH_PX = 180;
const SIGNED_IN_COLUMN_WIDTH_PX = 160;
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
  const locale = useLocale() as Locale;
  const router = useRouter();
  const tFilters = useTranslations("adminAccess.workspace");
  const filterState = useAdminUserFilters();
  const { filters, isFiltered, setSearch, clear } = filterState;
  const { q: _q, ...choices } = filters;
  const choiceCount = Object.values(choices).filter(Boolean).length;

  // The input follows every keystroke; only the URL (and so the request) waits for a pause.
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const applySearch = useDebouncedCallback(setSearch, ADMIN_USER_SEARCH_DEBOUNCE_MS);

  const users = useAdminUsers(filters);
  const actionsFor = useAccountActions();
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminUserListItem | null>(null);
  const pager = useCursorPages(users, filters);
  const items = pager.items;
  const state = screenStateOf(users, { isEmpty: items?.length === 0 });

  // Every state renders the same fragment shape with the toolbar first, so React keeps the search
  // box (and its focus) mounted while the list below it loads, empties or fails.
  const toolbar = (
    // The count sits on its own line: beside the filters it squeezed them into truncated stubs on a phone.
    <VStack gap={2} className="mb-4">
      <HStack gap={2} wrap="wrap" vAlign="center" className="min-w-0">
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
        <FilterDialog
          title={tFilters("filterTitle")}
          toggleLabel={tFilters("filterToggle", { count: choiceCount })}
          clearLabel={t("list.clear")}
          doneLabel={tFilters("filterDone")}
          onClear={isFiltered ? resetFilters : undefined}
        >
          <AdminUserFilterFields state={filterState} />
        </FilterDialog>
        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          <AdminUserFilterFields state={filterState} isLabelHidden />
        </div>
        {isFiltered ? (
          <Button variant="ghost" size="sm" label={t("list.clear")} onClick={resetFilters} />
        ) : null}
      </HStack>
      {items ? (
        <Text type="supporting">{t("list.count", { count: formatNumber(items.length, locale) })}</Text>
      ) : null}
    </VStack>
  );

  // Saying "no role" or "never signed in" for a list that does not send them would be wrong.
  const hasAccessColumns = items?.some((user) => user.globalRoles !== undefined) ?? false;
  const allColumns: TableColumn<AdminUserListItem>[] = [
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
      key: ACCESS_COLUMNS.ROLES,
      header: t("list.columns.roles"),
      width: pixel(ROLES_COLUMN_WIDTH_PX),
      // A service account carries a worker role an admin cannot grant, so its kind says more.
      renderCell: (user) =>
        user.type === ADMIN_USER_TYPES.SERVICE
          ? t(`type.${user.type}`)
          : user.globalRoles?.length
            ? user.globalRoles.map((role) => roleName(role)).join(", ")
            : t("list.noRole"),
    },
    {
      key: ACCESS_COLUMNS.SIGNED_IN,
      header: t("list.columns.signedIn"),
      width: pixel(SIGNED_IN_COLUMN_WIDTH_PX),
      renderCell: (user) =>
        user.lastSignInAt ? formatTimeAgo(user.lastSignInAt, locale) : t("list.neverSignedIn"),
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
      renderCell: (user) => rowMenu(user),
    },
  ];

  const columns = hasAccessColumns
    ? allColumns
    : allColumns.filter(({ key }) => !Object.values(ACCESS_COLUMNS).some((name) => name === key));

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
            {/* The table is wider than a phone, and a row's actions must not be the part scrolled away. */}
            <div className="sm:hidden">
              <List hasDividers>
                {items.map((user) => (
                  <ListItem
                    key={user.id}
                    label={<Link href={ADMIN_ROUTES.user(user.id)}>{user.displayName}</Link>}
                    description={
                      <span className="flex flex-col items-start gap-1">
                        <span className="break-all">{user.email ?? t("detail.noEmail")}</span>
                        <AdminUserStatusBadge status={user.status} />
                      </span>
                    }
                    endContent={rowMenu(user)}
                  />
                ))}
              </List>
            </div>
            <div className="hidden sm:block">
              <Table
                data={[...items]}
                columns={columns}
                idKey={USER_ID_KEY}
                hasHover
                textOverflow={TRUNCATE_CELLS}
                plugins={{
                  rowLink: userRowLink((user: AdminUserListItem) => router.push(ADMIN_ROUTES.user(user.id))),
                }}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-col items-center gap-2">
            <CursorPager pager={pager} />
          </div>
        </>
      ) : null}
      {editing ? (
        <EditUserDialog
          userId={editing}
          onClose={() => setEditing(null)}
          onOpenRoles={() => router.push(ADMIN_ROUTES.userAccess(editing))}
        />
      ) : null}
      {deleting ? (
        <DeleteUserDialog
          user={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => setDeleting(null)}
        />
      ) : null}
    </PageShell>
  );

  function rowMenu(user: AdminUserListItem) {
    const { edit, remove } = actionsFor(user);
    return (
      <MoreMenu
        size="sm"
        alignment={MENU_ALIGNMENT}
        label={t("list.rowActions", { name: user.displayName })}
        items={[
          {
            label: t("list.viewDetails"),
            onClick: () => router.push(ADMIN_ROUTES.user(user.id)),
          },
          ...(edit
            ? [
                {
                  label: t("actions.edit"),
                  description: edit.blocked,
                  isDisabled: Boolean(edit.blocked),
                  onClick: () => setEditing(user.id),
                },
              ]
            : []),
          ...(remove
            ? [
                {
                  label: t("actions.delete"),
                  description: remove.blocked,
                  isDisabled: Boolean(remove.blocked),
                  onClick: () => setDeleting(user),
                },
              ]
            : []),
        ]}
      />
    );
  }

  function roleName(role: string) {
    const known = Object.values(GRANTABLE_ROLES).find((value) => value === role);
    return known ? t(`roles.names.${known}`) : role;
  }

  function resetFilters() {
    setSearchInput("");
    clear();
  }
}
