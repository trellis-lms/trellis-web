"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { INBOX_COUNT_CAP } from "@/entities/inbox/inbox.constants";
import { isOverInboxCap, unreadLabel } from "@/entities/inbox/inbox.utils";
import { INBOX_LATEST } from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useInbox } from "../hooks/useInbox";
import { InboxBellView } from "./InboxBellView";
import { InboxRow } from "./InboxRow";

/** The bell over the inbox derived from the sample store. */
export function MockInboxBell({ area }: { area: AreaId }) {
  const t = useTranslations("notification.inbox"),
    inbox = useInbox(area),
    preview = useOptionalInstructorPreview();
  const [isOpen, setIsOpen] = useState(false);
  if (!inbox || !preview) return null;
  const count = inbox.unread.size;
  const unread = { count, hasMore: false };
  const badge = unreadLabel(unread);
  const label = !badge
    ? t("title")
    : isOverInboxCap(unread)
      ? t("bellUnreadMore", { count: INBOX_COUNT_CAP })
      : t("bellUnread", { count: badge });
  const latest = inbox.items.slice(0, INBOX_LATEST);
  const open = (item: InboxItem) => {
    inbox.markRead([item.id]);
    setIsOpen(false);
  };
  return (
    <InboxBellView
      area={area}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      label={label}
      badge={badge}
      onMarkAll={count ? () => inbox.markRead(inbox.items.map((item) => item.id)) : undefined}
    >
      {latest.length ? (
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {latest.map((item) => (
            <li key={item.id}>
              <InboxRow
                item={item}
                isUnread={inbox.unread.has(item.id)}
                now={preview.classNow}
                onOpen={open}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-6 text-center text-sm text-fg-muted">{t("empty")}</p>
      )}
    </InboxBellView>
  );
}
