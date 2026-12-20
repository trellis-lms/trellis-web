"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import { INBOX_LATEST } from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { Bell } from "@/ui/icons/lucide";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useInbox } from "../hooks/useInbox";
import { InboxRow } from "./InboxRow";

/** The popover hangs under the bell and lines up with its end, the header's right edge. */
const POPOVER = { WIDTH: "22rem", PLACEMENT: "below", ALIGNMENT: "end", PRESENTATION: "adaptive" } as const;
/** Past this the badge says "9+": the exact count is on the page. */
const BADGE_CAP = 9;

/** The bell in the header: unread count, the latest items, and the way to the full inbox. */
export function InboxBell({ area }: { area: AreaId }) {
  const t = useTranslations("notification.inbox"),
    inbox = useInbox(area),
    preview = useOptionalInstructorPreview();
  const [isOpen, setIsOpen] = useState(false);
  if (!inbox || !preview) return null;
  const count = inbox.unread.size;
  const latest = inbox.items.slice(0, INBOX_LATEST);
  const open = (item: InboxItem) => {
    inbox.markRead([item.id]);
    setIsOpen(false);
  };
  return (
    <Popover
      isOpen={isOpen}
      onOpenChange={setIsOpen}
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
            {count ? (
              <Button
                size="sm"
                variant="ghost"
                label={t("markAll")}
                onClick={() => inbox.markRead(inbox.items.map((item) => item.id))}
              />
            ) : null}
          </div>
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
          <div className="border-t border-border p-2">
            <Button
              size="sm"
              variant="ghost"
              label={t("seeAll")}
              href={
                area === AREA_IDS.INSTRUCTOR
                  ? STUDIO_ROUTES.studioNotifications
                  : NOTIFICATION_ROUTES.notifications
              }
              onClick={() => setIsOpen(false)}
            />
          </div>
        </div>
      }
    >
      <span className="relative inline-flex">
        <Button
          size="sm"
          variant="ghost"
          label={count ? t("bellUnread", { count }) : t("title")}
          isIconOnly
          icon={<Icon icon={Bell} size="sm" />}
        />
        {count ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-xs leading-none font-semibold text-on-brand"
          >
            {count > BADGE_CAP ? `${BADGE_CAP}+` : count}
          </span>
        ) : null}
      </span>
    </Popover>
  );
}
