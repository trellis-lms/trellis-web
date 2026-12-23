"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { unreadLabel } from "@/entities/inbox/inbox.utils";
import {
  INBOX_KINDS,
  INBOX_PAGE_SIZE,
  INBOX_READ_FILTERS,
  type InboxReadFilter,
} from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { PageShell } from "@/ui/layout/PageShell";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useInbox } from "../hooks/useInbox";
import { InboxFilters } from "../shared/InboxFilters";
import { InboxGroups } from "../shared/InboxGroups";

/**
 * The whole inbox of the area's viewer, newest first and grouped by day, with the read and kind
 * filters the bell has no room for. The bell's "See all" opens it.
 */
export function MockInboxPage({ area }: { area: AreaId }) {
  const t = useTranslations("notification.inbox"),
    inbox = useInbox(area),
    preview = useOptionalInstructorPreview();
  const [read, setRead] = useState<InboxReadFilter>(INBOX_READ_FILTERS.ALL);
  const [kind, setKind] = useState<string>(FILTER_ALL);
  if (!inbox || !preview)
    return <PageShell title={t("title")} state="empty" empty={<EmptyState title={t("empty")} />} />;
  const now = preview.classNow;
  const items = inbox.items.filter(
    (item) =>
      (read === INBOX_READ_FILTERS.ALL || inbox.unread.has(item.id)) &&
      (kind === FILTER_ALL || item.kind === kind),
  );
  const open = (item: InboxItem) => inbox.markRead([item.id]);
  return (
    <PageShell
      title={t("title")}
      description={t(area === AREA_IDS.INSTRUCTOR ? "pageNoteTeacher" : "pageNoteStudent")}
      actions={
        inbox.unread.size ? (
          <Button
            variant="secondary"
            size="sm"
            label={t("markAll")}
            onClick={() => inbox.markRead(inbox.items.map((item) => item.id))}
          />
        ) : undefined
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        <InboxFilters
          read={read}
          onReadChange={setRead}
          kind={kind}
          onKindChange={setKind}
          kinds={Object.values(INBOX_KINDS).filter((value) =>
            inbox.items.some((item) => item.kind === value),
          )}
          unread={unreadLabel({ count: inbox.unread.size, hasMore: false })}
        />
        {items.length ? (
          <PagedList items={items} pageSize={INBOX_PAGE_SIZE}>
            {(page) => (
              <InboxGroups
                items={page}
                now={now}
                isUnread={(item) => inbox.unread.has(item.id)}
                onOpen={open}
              />
            )}
          </PagedList>
        ) : (
          <EmptyState
            title={read === INBOX_READ_FILTERS.UNREAD ? t("noneUnread") : t("empty")}
            description={t("emptyNote")}
          />
        )}
      </div>
    </PageShell>
  );
}
