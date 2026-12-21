"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import {
  INBOX_DAY_GROUPS,
  INBOX_KINDS,
  INBOX_PAGE_SIZE,
  INBOX_READ_FILTERS,
  type InboxReadFilter,
} from "@/entities/instructor/inbox/inbox.constants";
import { inboxDayGroup } from "@/entities/instructor/inbox/inbox.selectors";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { PageShell } from "@/ui/layout/PageShell";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useInbox } from "../hooks/useInbox";
import { InboxRow } from "../shared/InboxRow";

/**
 * The whole inbox of the area's viewer, newest first and grouped by day, with the read and kind
 * filters the bell has no room for. The bell's "See all" opens it.
 */
export function InboxPage({ area }: { area: AreaId }) {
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
        <div className="flex flex-wrap items-end gap-3">
          <SegmentedControl
            size="sm"
            label={t("readLabel")}
            value={read}
            onChange={(value) => setRead(value as InboxReadFilter)}
          >
            <SegmentedControlItem value={INBOX_READ_FILTERS.ALL} label={t("filters.all")} />
            <SegmentedControlItem
              value={INBOX_READ_FILTERS.UNREAD}
              label={t("filters.unread", { count: inbox.unread.size })}
            />
          </SegmentedControl>
          <span className="w-full sm:w-64">
            <Selector
              label={t("kindLabel")}
              value={kind}
              options={[
                { value: FILTER_ALL, label: t("filters.allKinds") },
                ...Object.values(INBOX_KINDS)
                  .filter((value) => inbox.items.some((item) => item.kind === value))
                  .map((value) => ({ value, label: t(`kindNames.${value}`) })),
              ]}
              onChange={setKind}
            />
          </span>
        </div>
        {items.length ? (
          <PagedList items={items} pageSize={INBOX_PAGE_SIZE}>
            {(page) =>
              Object.values(INBOX_DAY_GROUPS).map((group) => {
                const rows = page.filter((item) => inboxDayGroup(item.at, now) === group);
                return rows.length ? (
                  <section key={group} className="min-w-0 space-y-2">
                    <h2 className="text-sm font-semibold text-fg-muted">{t(`groups.${group}`)}</h2>
                    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                      {rows.map((item) => (
                        <li key={item.id}>
                          <InboxRow
                            item={item}
                            isUnread={inbox.unread.has(item.id)}
                            now={now}
                            onOpen={open}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null;
              })
            }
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
