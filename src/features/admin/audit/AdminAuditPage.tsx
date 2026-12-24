"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { AUDIT_ERROR_MESSAGES, AUDIT_EXPORT_FILE_NAME, AUDIT_TABS } from "@/entities/audit/audit.constants";
import {
  useAccountNames,
  useAuditEvents,
  useAuditSettings,
  useExportAuditEvents,
  useSecurityEvents,
} from "@/entities/audit/audit.queries";
import {
  isAuditSearchFiltered,
  parseRetention,
  switchAuditTab,
  toAuditEventQuery,
  toSecurityEventQuery,
} from "@/entities/audit/audit.utils";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { getApiErrorMessage, useApiErrorHandler } from "@/shared/api/errors";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { saveFile } from "@/shared/lib/download";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Download } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { AuditEventDialog } from "./AuditEventDialog";
import { AuditFilters } from "./AuditFilters";
import { accountIdsOf, toAuditRow, toSecurityRow, type AuditRow } from "./auditRows";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { AuditTable } from "./AuditTable";
import { useAuditSearch } from "./useAuditSearch";

const SKELETON_ROWS = 6;
const PANEL_ID = "audit-panel";
const TAB_ROLE = "tablist";

export function AdminAuditPage() {
  return (
    <RequirePermission permission={PERMISSIONS.AUDIT_READ}>
      <AuditLog />
    </RequirePermission>
  );
}

function AuditLog() {
  const t = useTranslations("adminAccess.auditLog");
  const tAll = useTranslations();
  const { can } = useCan();
  const { search, replace, change } = useAuditSearch();
  const isSecurity = search.tab === AUDIT_TABS.SECURITY;
  const [opened, setOpened] = useState<AuditRow>();

  const events = useAuditEvents(toAuditEventQuery(search), !isSecurity);
  const securityEvents = useSecurityEvents(toSecurityEventQuery(search), isSecurity);
  const list = isSecurity ? securityEvents : events;
  const pages = isSecurity
    ? securityEvents.data?.pages.map((page) => ({ items: page.items.map(toSecurityRow) }))
    : events.data?.pages.map((page) => ({ items: page.items.map(toAuditRow) }));
  const pager = useCursorPages<AuditRow>({
    data: pages && { pages },
    hasNextPage: list.hasNextPage,
    isFetchingNextPage: list.isFetchingNextPage,
    fetchNextPage,
  });
  const rows = pager.items;
  const { names } = useAccountNames(rows ? accountIdsOf(rows) : []);

  const settings = useAuditSettings();
  const exportEvents = useExportAuditEvents();
  const feedback = useMutationFeedback<Blob>({
    success: t("exported"),
    error: { codeMessages: AUDIT_ERROR_MESSAGES },
  });
  const handleApiError = useApiErrorHandler();

  // A next page that fails keeps the rows already on screen, so it is not the screen's error state.
  const state = screenStateOf(
    { isPending: list.isPending, isError: list.isError && !list.data, error: list.error },
    { isEmpty: rows?.length === 0 },
  );
  const isFiltered = isAuditSearchFiltered(search);
  const clear = () => replace({ tab: search.tab });

  // Each state renders the same shape with the toolbar first, so the filter boxes keep their focus.
  const frame = (body: React.ReactNode) => (
    <>
      <TabList
        role={TAB_ROLE}
        hasDivider
        value={search.tab}
        onChange={(value) =>
          replace(
            switchAuditTab(search, value === AUDIT_TABS.SECURITY ? AUDIT_TABS.SECURITY : AUDIT_TABS.ACTIVITY),
          )
        }
      >
        <Tab value={AUDIT_TABS.ACTIVITY} label={t("tabs.activity")} panelId={PANEL_ID} />
        <Tab value={AUDIT_TABS.SECURITY} label={t("tabs.security")} panelId={PANEL_ID} />
      </TabList>
      <div id={PANEL_ID} className="mt-4">
        <AuditFilters search={search} onChange={change} onClear={clear} />
        {body}
      </div>
    </>
  );

  const errorView = frame(
    <ErrorState
      title={t("errorTitle")}
      description={getApiErrorMessage(list.error, tAll, {
        codeMessages: AUDIT_ERROR_MESSAGES,
        validationMessages: AUDIT_ERROR_MESSAGES,
      })}
      retryLabel={tAll("common.actions.retry")}
      onRetry={() => void list.refetch()}
    />,
  );

  return (
    <PageShell
      title={t("title")}
      description={[t("description"), retentionNotice()].filter(Boolean).join(" ")}
      actions={
        !isSecurity && can(PERMISSIONS.AUDIT_EXPORT) ? (
          <Button
            label={t("export")}
            icon={<Download />}
            isLoading={exportEvents.isPending}
            onClick={() =>
              exportEvents.mutate(toAuditEventQuery(search), {
                onSuccess: (file) => {
                  saveFile(file, AUDIT_EXPORT_FILE_NAME);
                  feedback.onSuccess(file);
                },
                onError: feedback.onError,
              })
            }
          />
        ) : undefined
      }
      state={state}
      loading={frame(
        <ul className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-12 w-full rounded-control" />
            </li>
          ))}
        </ul>,
      )}
      empty={frame(
        <EmptyState
          title={isFiltered ? t("emptyFilteredTitle") : t("emptyTitle")}
          description={isFiltered ? t("emptyFilteredDescription") : t("emptyDescription")}
          actions={isFiltered ? <Button label={t("filters.clear")} onClick={clear} /> : undefined}
        />,
      )}
      error={errorView}
      notFound={errorView}
    >
      {rows
        ? frame(
            <>
              <AuditTable rows={rows} tab={search.tab} names={names} onOpen={setOpened} />
              {pager.totalPages > 1 ? (
                <div className="mt-4 flex justify-center">
                  <Pagination
                    size="sm"
                    label={tAll("shell.pagination")}
                    page={pager.page}
                    totalPages={pager.totalPages}
                    isDisabled={pager.isLoading}
                    onChange={(page) => void pager.goTo(page)}
                  />
                </div>
              ) : null}
              {opened ? (
                <AuditEventDialog
                  row={opened}
                  tab={search.tab}
                  names={names}
                  onClose={() => setOpened(undefined)}
                  onFilterActor={(actor) => {
                    setOpened(undefined);
                    replace({ tab: search.tab, actor });
                  }}
                  onFilterCorrelation={(correlation) => {
                    setOpened(undefined);
                    replace({ tab: search.tab, correlation });
                  }}
                />
              ) : null}
            </>,
          )
        : null}
    </PageShell>
  );

  async function fetchNextPage() {
    const result = await list.fetchNextPage();
    if (result.isError) handleApiError(result.error);
  }

  function retentionNotice() {
    if (!settings.data) return undefined;
    const retention = parseRetention(settings.data.retention);
    if (!retention) return t("retention.indefinite");
    const period = t(`retention.${retention.unit}`, { count: retention.count });
    return settings.data.purgeEnabled ? t("retention.purged", { period }) : t("retention.kept", { period });
  }
}
