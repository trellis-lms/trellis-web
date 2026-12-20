"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_ERROR_MESSAGES,
  NOTIFICATION_PAGE_SIZE,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_STATUSES,
  type NotificationAudience,
} from "@/entities/notification/notification.constants";
import { useNotifications } from "@/entities/notification/notification.queries";
import {
  ADMIN_FILTER_KINDS,
  applyAdminFilters,
  type AdminFilterField,
  type AdminFilterValue,
  type AdminFilterValues,
} from "@/features/admin/shared/filters/adminFilters";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Plus, Search } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import type { AdminFilterBar as AdminFilterBarComponent } from "@/features/admin/shared/filters/AdminFilterBar";
import type { NOTICE_ACTIONS } from "../components/adminNotices.constants";
import type { NoticeRow } from "../components/NoticeTable";
import {
  NOTICE_FILTERS,
  NOTICE_SEARCH_INPUT_TYPE,
  NOTICE_SEARCH_WIDTH,
  NOTICE_SKELETON_ROWS,
} from "../components/adminNotices.constants";

// Loaded on the first click: the dialogs and their form controls stay out of the list's bundle.
// The date-range picker is the heaviest control on the page and is not needed to read the first rows.
const AdminFilterBar = dynamic(
  () => import("@/features/admin/shared/filters/AdminFilterBar").then((module) => module.AdminFilterBar),
  { loading: () => <Skeleton className="h-16 w-full rounded-control" /> },
) as typeof AdminFilterBarComponent;
const NoticeTable = dynamic(() => import("../components/NoticeTable").then((module) => module.NoticeTable), {
  loading: () => <NoticesSkeleton />,
});
const NoticeConfirmDialog = dynamic(() =>
  import("../components/NoticeConfirmDialog").then((module) => module.NoticeConfirmDialog),
);
const NoticeComposeDialog = dynamic(() =>
  import("../components/NoticeComposeDialog").then((module) => module.NoticeComposeDialog),
);

type ComposeTarget = { notificationCode?: string };
type PendingAction = { kind: typeof NOTICE_ACTIONS.PUBLISH | typeof NOTICE_ACTIONS.ARCHIVE; row: NoticeRow };

function NoticesSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-control border border-border bg-surface p-4">
      {Array.from({ length: NOTICE_SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full rounded-control" />
      ))}
    </div>
  );
}

/**
 * The manager's notice list: write, edit, post and archive. Rows come as keyset pages shown one at a
 * time; the list endpoint filters by `query` and `audience` only, so status, level and date narrow the
 * page on screen until the backend takes them (see the plan's "backend has / missing" table).
 */
export function AdminNoticesPage() {
  const t = useTranslations("notification.admin");
  const tSeverity = useTranslations("notification.severity");
  const tAll = useTranslations();
  const { can, isPending: isPermissionPending } = useCan();
  const canManage = can(PERMISSIONS.NOTIFICATION_MANAGE);

  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<AdminFilterValues>({});
  const [compose, setCompose] = useState<ComposeTarget | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const applySearch = useDebouncedCallback((value: string) => setQuery(value.trim()));

  const audienceFilter = filterValues[NOTICE_FILTERS.AUDIENCE];
  const audience =
    typeof audienceFilter === "string" && audienceFilter !== FILTER_ALL
      ? (audienceFilter as NotificationAudience)
      : undefined;
  const notifications = useNotifications({
    first: NOTIFICATION_PAGE_SIZE,
    query: query || undefined,
    audience,
  });
  const pager = useCursorPages(notifications);

  const fields = useMemo<AdminFilterField<NoticeRow>[]>(
    () => [
      {
        kind: ADMIN_FILTER_KINDS.SELECT,
        key: NOTICE_FILTERS.STATUS,
        label: t("filters.status"),
        value: (row) => row.status,
        options: Object.values(NOTIFICATION_STATUSES).map((value) => ({
          value,
          label: t(`status.${value}`),
        })),
      },
      {
        kind: ADMIN_FILTER_KINDS.SELECT,
        key: NOTICE_FILTERS.SEVERITY,
        label: t("filters.severity"),
        value: (row) => row.severity,
        options: Object.values(NOTIFICATION_SEVERITIES).map((value) => ({
          value,
          label: tSeverity(value),
        })),
      },
      {
        kind: ADMIN_FILTER_KINDS.SELECT,
        key: NOTICE_FILTERS.AUDIENCE,
        label: t("filters.audience"),
        value: (row) => row.audience,
        options: Object.values(NOTIFICATION_AUDIENCES).map((value) => ({
          value,
          label: t(`audience.${value}`),
        })),
      },
      {
        kind: ADMIN_FILTER_KINDS.DATE_RANGE,
        key: NOTICE_FILTERS.CREATED_AT,
        label: t("filters.createdAt"),
        value: (row) => row.createdAt,
      },
    ],
    [t, tSeverity],
  );

  const rows: NoticeRow[] | undefined = pager.items?.map((item) => ({
    code: item.code,
    title: item.title,
    status: item.status,
    severity: item.severity,
    audience: item.audience,
    createdAt: item.createdAt,
    publishedAt: item.publishedAt,
  }));
  // Audience is already narrowed by the server; the other filters narrow the page that was loaded.
  const visibleRows = rows
    ? applyAdminFilters(
        rows,
        fields.filter((field) => field.key !== NOTICE_FILTERS.AUDIENCE),
        filterValues,
      )
    : undefined;
  const state = screenStateOf(notifications, {
    isEmpty: rows?.length === 0 && !query && audience === undefined,
  });

  const composeButton = canManage ? (
    <Button variant="primary" icon={<Plus />} label={t("compose")} onClick={() => setCompose({})} />
  ) : null;

  if (!isPermissionPending && !canManage) {
    return (
      <PageShell title={t("title")} description={t("description")}>
        <EmptyState title={t("noAccessTitle")} description={t("noAccessDescription")} />
      </PageShell>
    );
  }

  return (
    <>
      <PageShell
        title={t("title")}
        description={t("description")}
        actions={composeButton}
        state={state}
        loading={<NoticesSkeleton />}
        empty={
          <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} actions={composeButton} />
        }
        error={
          <ErrorState
            title={t("errorTitle")}
            description={getApiErrorMessage(notifications.error, tAll, {
              codeMessages: NOTIFICATION_ERROR_MESSAGES,
            })}
            retryLabel={tAll("common.actions.retry")}
            onRetry={() => void notifications.refetch()}
          />
        }
      >
        {visibleRows && rows ? (
          <div className="flex flex-col gap-4">
            <span className="w-full sm:w-72">
              <TextInput
                label={t("searchLabel")}
                isLabelHidden
                type={NOTICE_SEARCH_INPUT_TYPE}
                startIcon={Search}
                value={searchInput}
                placeholder={t("searchPlaceholder")}
                width={NOTICE_SEARCH_WIDTH}
                onChange={(next) => {
                  setSearchInput(next);
                  applySearch(next);
                }}
              />
            </span>
            <AdminFilterBar
              fields={fields}
              rows={rows}
              values={filterValues}
              onChange={(key: string, value: AdminFilterValue) =>
                setFilterValues({ ...filterValues, [key]: value })
              }
              onClear={() => setFilterValues({})}
            />
            {visibleRows.length > 0 ? (
              <>
                <div className="min-w-0 rounded-control border border-border bg-surface">
                  <NoticeTable
                    rows={visibleRows}
                    canManage={canManage}
                    onEdit={(row) => setCompose({ notificationCode: row.code })}
                    onAction={(kind, row) => setPending({ kind, row })}
                  />
                </div>
                {/* Only status, level and date are page-local; say so where the rows are, not above the fold. */}
                <p className="text-xs text-fg-muted">{t("filters.pageNote")}</p>
              </>
            ) : (
              <EmptyState title={t("emptySearchTitle")} description={t("emptySearchDescription")} />
            )}
            <div className="flex justify-center">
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
          </div>
        ) : null}
      </PageShell>
      {compose ? (
        <NoticeComposeDialog notificationCode={compose.notificationCode} onClose={() => setCompose(null)} />
      ) : null}
      {pending ? (
        <NoticeConfirmDialog
          kind={pending.kind}
          notice={{
            code: pending.row.code,
            title: pending.row.title,
            audienceLabel: t(`audience.${pending.row.audience}`),
          }}
          onClose={() => setPending(null)}
        />
      ) : null}
    </>
  );
}
