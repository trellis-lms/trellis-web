"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { INBOX_COUNT_CAP } from "@/entities/inbox/inbox.constants";
import {
  useInboxItems,
  useInboxUnreadCount,
  useMarkInboxItemRead,
  useMarkInboxReadUntil,
} from "@/entities/inbox/inbox.queries";
import { isOverInboxCap, toInboxEntry, unreadLabel } from "@/entities/inbox/inbox.utils";
import type { InboxEntry } from "@/entities/inbox/inbox.types";
import { INBOX_LATEST } from "@/entities/instructor/inbox/inbox.constants";
import { getApiErrorMessage } from "@/shared/api/errors";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useInboxStream } from "../hooks/useInboxStream";
import { InboxBellView, inboxPageHref } from "./InboxBellView";
import { InboxRow } from "./InboxRow";

const LATEST_PARAMS = { first: INBOX_LATEST } as const;

/** The bell over the real inbox, kept current by the live stream it opens. */
export function RemoteInboxBell({ area }: { area: AreaId }) {
  const t = useTranslations("notification.inbox"),
    tAll = useTranslations();
  const [isOpen, setIsOpen] = useState(false);
  const unread = useInboxUnreadCount(),
    list = useInboxItems(LATEST_PARAMS, { enabled: isOpen }),
    markRead = useMarkInboxItemRead(),
    markReadUntil = useMarkInboxReadUntil();
  useInboxStream();

  const badge = unread.data ? unreadLabel(unread.data) : null;
  const firstPage = list.data?.pages[0];
  const latest = firstPage?.items.map((item) => toInboxEntry(item, inboxPageHref(area)));
  const label = !badge
    ? t("title")
    : unread.data && isOverInboxCap(unread.data)
      ? t("bellUnreadMore", { count: INBOX_COUNT_CAP })
      : t("bellUnread", { count: badge });
  const open = (entry: InboxEntry) => {
    if (entry.isUnread) markRead.mutate(entry.id);
    setIsOpen(false);
  };

  return (
    <InboxBellView
      area={area}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      label={label}
      badge={badge}
      onMarkAll={badge && firstPage ? () => markReadUntil.mutate(firstPage.loadedAt) : undefined}
    >
      {list.isError ? (
        <div role="alert" className="flex flex-col items-center gap-2 px-4 py-4 text-center text-sm">
          <p>{latest ? t("partialTitle") : getApiErrorMessage(list.error, tAll)}</p>
          <Button
            size="sm"
            variant="secondary"
            label={tAll("common.actions.retry")}
            onClick={() => void list.refetch()}
          />
        </div>
      ) : null}
      {latest?.length && firstPage ? (
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {latest.map((entry) => (
            <li key={entry.id}>
              <InboxRow
                item={entry}
                isUnread={entry.isUnread}
                now={firstPage.loadedAt}
                onOpen={() => open(entry)}
              />
            </li>
          ))}
        </ul>
      ) : latest ? (
        <p className="px-4 py-6 text-center text-sm text-fg-muted">{t("empty")}</p>
      ) : list.isPending ? (
        <div aria-busy="true" className="flex flex-col gap-2 p-4">
          <Skeleton className="h-12 w-full rounded-control" />
          <Skeleton className="h-12 w-full rounded-control" />
        </div>
      ) : null}
    </InboxBellView>
  );
}
