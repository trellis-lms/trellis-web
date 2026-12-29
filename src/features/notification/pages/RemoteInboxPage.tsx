"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useCan } from "@/entities/auth/auth.queries";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { INBOX_BACKEND_KINDS } from "@/entities/inbox/inbox.constants";
import {
  useInboxItems,
  useInboxUnreadCount,
  useMarkInboxItemRead,
  useMarkInboxReadUntil,
} from "@/entities/inbox/inbox.queries";
import { toInboxEntry, unreadLabel } from "@/entities/inbox/inbox.utils";
import type { InboxItemDto } from "@/entities/inbox/inbox.types";
import {
  INBOX_PAGE_SIZE,
  INBOX_READ_FILTERS,
  type InboxReadFilter,
} from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { ANNOUNCEMENT_READERS } from "@/shared/navigation/appAreas";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell } from "@/ui/layout/PageShell";
import { inboxPageHref } from "../shared/InboxBellView";
import { InboxFilters } from "../shared/InboxFilters";
import { InboxGroups } from "../shared/InboxGroups";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

const BACKEND_KINDS = Object.keys(INBOX_BACKEND_KINDS) as InboxItemDto["kind"][];
const SKELETON_ROWS = 4;
const PARTIAL_STATUS = "warning" as const;

/**
 * The person's real inbox: keyset pages, newest first, filtered by the server. The bell in the
 * header keeps the live stream; this page follows the same queries.
 */
export function RemoteInboxPage({ area }: { area: AreaId }) {
  const t = useTranslations("notification.inbox"),
    tAll = useTranslations();
  const { canAny } = useCan();
  const [read, setRead] = useState<InboxReadFilter>(INBOX_READ_FILTERS.ALL);
  const [kind, setKind] = useState<string>(FILTER_ALL);
  const params = {
    first: INBOX_PAGE_SIZE,
    unread: read === INBOX_READ_FILTERS.UNREAD ? true : undefined,
    kind: BACKEND_KINDS.find((value) => INBOX_BACKEND_KINDS[value] === kind),
  };
  const list = useInboxItems(params),
    unread = useInboxUnreadCount(),
    markRead = useMarkInboxItemRead(),
    markReadUntil = useMarkInboxReadUntil();

  const loadedAt = list.data?.pages[0]?.loadedAt;
  const pager = useCursorPages(list, params);
  const entries = pager.items?.map((item) => toInboxEntry(item, inboxPageHref(area)));
  const unreadIds = new Set(entries?.filter((entry) => entry.isUnread).map((entry) => entry.id));
  const badge = unread.data ? unreadLabel(unread.data) : null;
  const open = (item: InboxItem) => {
    if (unreadIds.has(item.id)) markRead.mutate(item.id);
  };

  return (
    <PageShell
      title={t("title")}
      description={t(area === AREA_IDS.INSTRUCTOR ? "pageNoteTeacher" : "pageNoteStudent")}
      actions={
        <>
          {area === AREA_IDS.LEARNER && canAny(ANNOUNCEMENT_READERS) ? (
            <Button
              variant="secondary"
              size="sm"
              label={t("announcements")}
              href={NOTIFICATION_ROUTES.announcements}
            />
          ) : null}
          {badge && loadedAt ? (
            <Button
              variant="secondary"
              size="sm"
              label={t("markAll")}
              isLoading={markReadUntil.isPending}
              onClick={() => markReadUntil.mutate(loadedAt)}
            />
          ) : null}
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        <InboxFilters
          read={read}
          onReadChange={setRead}
          kind={kind}
          onKindChange={setKind}
          kinds={BACKEND_KINDS.map((value) => INBOX_BACKEND_KINDS[value])}
          unread={badge}
        />
        {list.isError && entries ? (
          <Banner
            status={PARTIAL_STATUS}
            title={t("partialTitle")}
            description={getApiErrorMessage(list.error, tAll)}
            endContent={
              <Button
                size="sm"
                variant="secondary"
                label={tAll("common.actions.retry")}
                onClick={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
              />
            }
          />
        ) : null}
        {entries?.length && loadedAt ? (
          <InboxGroups
            items={entries}
            now={loadedAt}
            isUnread={(item) => unreadIds.has(item.id)}
            onOpen={open}
          />
        ) : entries ? (
          <EmptyState
            title={read === INBOX_READ_FILTERS.UNREAD ? t("noneUnread") : t("empty")}
            description={t("emptyNote")}
          />
        ) : list.isError ? (
          <ErrorState
            title={t("errorTitle")}
            description={getApiErrorMessage(list.error, tAll)}
            retryLabel={tAll("common.actions.retry")}
            onRetry={() => void list.refetch()}
          />
        ) : (
          <div aria-busy="true" className="flex flex-col gap-2">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-card" />
            ))}
          </div>
        )}
        <CursorPager pager={pager} />
      </div>
    </PageShell>
  );
}
