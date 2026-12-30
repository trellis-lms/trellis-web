"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { INBOX_KINDS, type InboxKind } from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { formatTimeAgo } from "@/shared/lib/format";
import {
  Bell,
  CalendarClock,
  CircleSlash,
  CircleCheck,
  FileText,
  Gamepad2,
  Inbox as InboxIcon,
  Megaphone,
  MessageSquare,
  Newspaper,
  UserPlus,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/** Each kind keeps one icon and tile colour, in the bell and on the page alike. */
const KIND_LOOK: Record<InboxKind, { icon: typeof FileText; tile: string; ink: string }> = {
  [INBOX_KINDS.STUDENT_JOINED]: { icon: UserPlus, tile: "bg-tint-mint", ink: "text-success" },
  [INBOX_KINDS.HAND_IN]: { icon: InboxIcon, tile: "bg-tint-amber", ink: "text-warning" },
  [INBOX_KINDS.ROUND_OPENED]: { icon: FileText, tile: "bg-info-subtle", ink: "text-info" },
  [INBOX_KINDS.RESULT_RELEASED]: { icon: CircleCheck, tile: "bg-tint-mint", ink: "text-success" },
  [INBOX_KINDS.REMINDER]: { icon: Bell, tile: "bg-tint-amber", ink: "text-warning" },
  [INBOX_KINDS.LIVE_CHALLENGE]: { icon: Gamepad2, tile: "bg-tint-amber", ink: "text-warning" },
  [INBOX_KINDS.CLASS_POST]: { icon: Newspaper, tile: "bg-info-subtle", ink: "text-info" },
  [INBOX_KINDS.DUE_DATE_CHANGED]: { icon: CalendarClock, tile: "bg-info-subtle", ink: "text-info" },
  [INBOX_KINDS.ASSIGNMENT_CANCELLED]: { icon: CircleSlash, tile: "bg-tint-rose", ink: "text-fg" },
  [INBOX_KINDS.NEW_MESSAGE]: { icon: MessageSquare, tile: "bg-info-subtle", ink: "text-info" },
  [INBOX_KINDS.NOTICE]: { icon: Megaphone, tile: "bg-tint-rose", ink: "text-fg" },
  [INBOX_KINDS.OTHER]: { icon: Bell, tile: "bg-info-subtle", ink: "text-info" },
};

/**
 * One notification: what happened, to what, and when; opening it marks it read. What it points at can be
 * switched off on the server: the row then stays, and opening it only marks it read.
 */
export function InboxRow({
  item,
  isUnread,
  now,
  onOpen,
}: {
  item: InboxItem;
  isUnread: boolean;
  now: string;
  onOpen: (item: InboxItem) => void;
}) {
  const t = useTranslations("notification.inbox"),
    locale = useLocale() as Locale;
  const look = KIND_LOOK[item.kind];
  const isOpen = useIsRouteOpen(item.href);
  const className = cn(
    "flex min-w-0 items-start gap-3 px-4 py-3 transition-colors duration-fast hover:bg-surface-hover",
    isUnread && "bg-canvas",
  );
  const content = (
    <>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-control", look.tile)}>
        <Icon icon={look.icon} size="sm" className={look.ink} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm break-words", isUnread && "font-semibold")}>
          {t(`kinds.${item.kind}`, {
            subject: item.subject,
            context: item.context ?? "",
            detail: item.detail ?? "",
          })}
        </span>
        {item.note ? <span className="block text-sm break-words text-fg-muted">{item.note}</span> : null}
        <span className="block text-xs text-fg-muted">
          {item.context ? `${item.context} · ` : ""}
          {formatTimeAgo(item.at, locale, new Date(now))}
        </span>
      </span>
      {isUnread ? (
        <span aria-label={t("unread")} className="mt-2 size-2 shrink-0 rounded-full bg-brand" />
      ) : null}
    </>
  );
  return isOpen ? (
    <Link href={item.href} onClick={() => onOpen(item)} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={() => onOpen(item)} className={cn(className, "w-full text-left")}>
      {content}
    </button>
  );
}
