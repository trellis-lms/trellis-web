"use client";
import { useTranslations } from "next-intl";
import { INBOX_DAY_GROUPS } from "@/entities/instructor/inbox/inbox.constants";
import { inboxDayGroup } from "@/entities/instructor/inbox/inbox.selectors";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { InboxRow } from "./InboxRow";

/** The page's rows under Today / Last 7 days / Earlier. */
export function InboxGroups({
  items,
  now,
  isUnread,
  onOpen,
}: {
  items: readonly InboxItem[];
  now: string;
  isUnread: (item: InboxItem) => boolean;
  onOpen: (item: InboxItem) => void;
}) {
  const t = useTranslations("notification.inbox");
  return Object.values(INBOX_DAY_GROUPS).map((group) => {
    const rows = items.filter((item) => inboxDayGroup(item.at, now) === group);
    return rows.length ? (
      <section key={group} className="min-w-0 space-y-2">
        <h2 className="text-sm font-semibold text-fg-muted">{t(`groups.${group}`)}</h2>
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {rows.map((item) => (
            <li key={item.id}>
              <InboxRow item={item} isUnread={isUnread(item)} now={now} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  });
}
