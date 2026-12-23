"use client";
import { useTranslations } from "next-intl";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { INBOX_READ_FILTERS, type InboxReadFilter } from "@/entities/instructor/inbox/inbox.constants";
import type { InboxKind } from "@/entities/instructor/inbox/inbox.constants";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";

/** The read and kind filters of the inbox page. */
export function InboxFilters({
  read,
  onReadChange,
  kind,
  onKindChange,
  kinds,
  unread,
}: {
  read: InboxReadFilter;
  onReadChange: (read: InboxReadFilter) => void;
  kind: string;
  onKindChange: (kind: string) => void;
  /** The kinds worth offering; each option's value is the UI kind. */
  kinds: readonly InboxKind[];
  /** The unread count as printed ("3", "99+"), or null when nothing is unread. */
  unread: string | null;
}) {
  const t = useTranslations("notification.inbox");
  return (
    <div className="flex flex-wrap items-end gap-3">
      <SegmentedControl
        size="sm"
        label={t("readLabel")}
        value={read}
        onChange={(value) => onReadChange(value as InboxReadFilter)}
      >
        <SegmentedControlItem value={INBOX_READ_FILTERS.ALL} label={t("filters.all")} />
        <SegmentedControlItem
          value={INBOX_READ_FILTERS.UNREAD}
          label={unread ? t("filters.unread", { count: unread }) : t("unread")}
        />
      </SegmentedControl>
      <span className="w-full sm:w-64">
        <Selector
          label={t("kindLabel")}
          value={kind}
          options={[
            { value: FILTER_ALL, label: t("filters.allKinds") },
            ...kinds.map((value) => ({ value, label: t(`kindNames.${value}`) })),
          ]}
          onChange={onKindChange}
        />
      </span>
    </div>
  );
}
