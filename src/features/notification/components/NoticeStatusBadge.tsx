import { useTranslations } from "next-intl";
import {
  NOTIFICATION_STATUSES,
  type NotificationStatus,
} from "@/entities/notification/notification.constants";
import { cn } from "@/ui/lib/cn";

const STATUS_CLASS: Record<NotificationStatus, string> = {
  [NOTIFICATION_STATUSES.DRAFT]: "bg-surface-sunken text-fg-muted",
  [NOTIFICATION_STATUSES.PUBLISHED]: "bg-success-subtle text-success",
  [NOTIFICATION_STATUSES.ARCHIVED]: "bg-surface-sunken text-fg-subtle",
};

export function NoticeStatusBadge({ status }: { status: NotificationStatus }) {
  const t = useTranslations("notification.admin.status");
  return (
    <span className={cn("inline-flex rounded-control px-2 py-0.5 text-xs font-medium", STATUS_CLASS[status])}>
      {t(status)}
    </span>
  );
}
