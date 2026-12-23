"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { Bell } from "@/ui/icons/lucide";

/** The popover hangs under the bell and lines up with its end, the header's right edge. */
const POPOVER = { WIDTH: "22rem", PLACEMENT: "below", ALIGNMENT: "end", PRESENTATION: "adaptive" } as const;

/** The full inbox page of an area. */
export const inboxPageHref = (area: AreaId) =>
  area === AREA_IDS.INSTRUCTOR ? STUDIO_ROUTES.studioNotifications : NOTIFICATION_ROUTES.notifications;

/** The bell and its popover; where the items come from is the caller's business. */
export function InboxBellView({
  area,
  isOpen,
  onOpenChange,
  label,
  badge,
  onMarkAll,
  children,
}: {
  area: AreaId;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** The bell's accessible name, with the unread count in words. */
  label: string;
  /** What the red badge prints, or null for no badge. */
  badge: string | null;
  /** Absent when there is nothing to mark. */
  onMarkAll?: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("notification.inbox");
  return (
    <Popover
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement={POPOVER.PLACEMENT}
      alignment={POPOVER.ALIGNMENT}
      width={POPOVER.WIDTH}
      padding={0}
      label={t("title")}
      presentation={POPOVER.PRESENTATION}
      content={
        <div className="flex max-h-128 min-w-0 flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <span className="font-semibold">{t("title")}</span>
            {onMarkAll ? <Button size="sm" variant="ghost" label={t("markAll")} onClick={onMarkAll} /> : null}
          </div>
          {children}
          <div className="border-t border-border p-2">
            <Button
              size="sm"
              variant="ghost"
              label={t("seeAll")}
              href={inboxPageHref(area)}
              onClick={() => onOpenChange(false)}
            />
          </div>
        </div>
      }
    >
      <span className="relative inline-flex">
        <Button size="sm" variant="ghost" label={label} isIconOnly icon={<Icon icon={Bell} size="sm" />} />
        {badge ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-xs leading-none font-semibold text-on-brand"
          >
            {badge}
          </span>
        ) : null}
      </span>
    </Popover>
  );
}
