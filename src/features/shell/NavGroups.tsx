"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Link, useLinkStatus, usePathname } from "@/i18n/navigation";
import { ChevronDown } from "@/ui/icons/lucide";
import { FOOTER_NAV_ENTRIES } from "@/shared/navigation/appAreas";
import type { NavActionId, NavEntryDef, NavGroupDef, NavItemDef } from "@/shared/navigation/appAreas.types";
import { currentNavItem } from "@/shared/navigation/appAreas.utils";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useUnreadMessages } from "@/features/messaging/hooks/useUnreadMessages";
import { cn } from "@/ui/lib/cn";
import { IconTile } from "@/ui/primitives/IconTile";
import { NAV_LOOKS } from "./navIcons";

/** Shared by the sidebar and the phone panel, so both rows keep the same metrics. */
const ITEM_CLASSES =
  "relative flex w-full shrink-0 items-center gap-3 rounded-control p-1.5 text-sm font-medium whitespace-nowrap text-fg-muted transition-colors duration-fast ease-standard hover:bg-surface-hover hover:text-fg";
const CURRENT_CLASSES = "bg-info-subtle font-semibold text-fg-brand hover:bg-info-subtle hover:text-fg-brand";
const CURRENT_TILE = "bg-brand text-on-brand";
// The clicked row answers at once, before the address (and so the current row) moves.
const PENDING_CLASSES = "has-data-nav-pending:bg-info-subtle has-data-nav-pending:text-fg-brand";
const HEADING_CLASSES = "px-1.5 pb-1 text-xs font-semibold text-fg-muted";
const TOGGLE_CLASSES =
  "flex w-full items-center justify-between gap-2 rounded-control px-1.5 py-1.5 text-xs font-semibold text-fg-muted transition-colors duration-fast ease-standard hover:bg-surface-hover hover:text-fg";

type ListProps = {
  items: readonly NavEntryDef[];
  isCollapsed: boolean;
  onNavigate?: (() => void) | undefined;
  onAction?: ((action: NavActionId) => void) | undefined;
  currentItem: NavItemDef | undefined;
  /** Entries that carry a dot show it only while this is true. */
  hasUnread: boolean;
};

/**
 * The area's groups, then the entries every area carries at the foot, so opening one of them never
 * changes the sidebar. The groups scroll; the foot stays in view.
 */
export function NavGroups({
  area,
  groups,
  isCollapsed = false,
  onNavigate,
  onAction,
}: {
  area: AreaId;
  groups: readonly NavGroupDef[];
  isCollapsed?: boolean;
  onNavigate?: () => void;
  onAction: (action: NavActionId) => void;
}) {
  const t = useTranslations("shell");
  const hasUnread = useUnreadMessages(area) > 0;
  const pathname = usePathname();
  // Chosen across all lists: a page under two entries (also in different groups) lights only the
  // more specific one.
  const currentItem = currentNavItem(
    [
      ...groups,
      {
        titleKey: null,
        items: FOOTER_NAV_ENTRIES.filter((item): item is NavItemDef => !("action" in item)),
      },
    ],
    pathname,
  );
  return (
    <>
      <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto", isCollapsed ? "gap-3" : "gap-5")}>
        {groups.map((group, index) =>
          group.titleKey && group.foldable && !isCollapsed ? (
            <FoldableGroup
              key={group.titleKey}
              title={t(`groups.${group.titleKey}`)}
              items={group.items}
              currentItem={currentItem}
              onNavigate={onNavigate}
              hasUnread={hasUnread}
            />
          ) : (
            <div
              key={group.titleKey ?? index}
              // Collapsed, a line stands in for the heading there is no room for.
              className={cn("flex flex-col gap-1", isCollapsed && index > 0 && "border-t border-border pt-3")}
            >
              {group.titleKey && !isCollapsed ? (
                <h2 className={HEADING_CLASSES}>{t(`groups.${group.titleKey}`)}</h2>
              ) : null}
              <NavList
                items={group.items}
                currentItem={currentItem}
                isCollapsed={isCollapsed}
                onNavigate={onNavigate}
                hasUnread={hasUnread}
              />
            </div>
          ),
        )}
      </div>
      <div className="shrink-0 border-t border-border pt-3">
        <NavList
          items={FOOTER_NAV_ENTRIES}
          currentItem={currentItem}
          isCollapsed={isCollapsed}
          onNavigate={onNavigate}
          onAction={onAction}
          hasUnread={hasUnread}
        />
      </div>
    </>
  );
}

function FoldableGroup({
  title,
  items,
  currentItem,
  onNavigate,
  hasUnread,
}: {
  title: string;
  items: readonly NavItemDef[];
  currentItem: NavItemDef | undefined;
  onNavigate?: (() => void) | undefined;
  hasUnread: boolean;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-col gap-1">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={TOGGLE_CLASSES}>
        <span>{title}</span>
        <Icon
          icon={ChevronDown}
          size="sm"
          className={cn("transition-transform duration-fast", !open && "-rotate-90")}
        />
      </button>
      {open ? (
        <NavList
          items={items}
          currentItem={currentItem}
          isCollapsed={false}
          onNavigate={onNavigate}
          hasUnread={hasUnread}
        />
      ) : null}
    </div>
  );
}

function NavList({ items, currentItem, isCollapsed, onNavigate, onAction, hasUnread }: ListProps) {
  const t = useTranslations("shell");
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        if ("action" in item) {
          const label = t(`nav.${item.labelKey}`);
          const look = NAV_LOOKS[item.icon];
          return (
            <li key={item.action}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={isCollapsed ? label : undefined}
                title={isCollapsed ? label : undefined}
                onClick={() => {
                  onNavigate?.();
                  onAction?.(item.action);
                }}
                className={cn(ITEM_CLASSES, "text-left", isCollapsed && "justify-center")}
              >
                <IconTile icon={look.icon} className={cn("size-8", look.tile)} />
                {isCollapsed ? null : <span className="truncate">{label}</span>}
              </button>
            </li>
          );
        }
        const current = item === currentItem;
        const look = NAV_LOOKS[item.icon];
        return (
          <li key={`${item.href}-${item.labelKey}`}>
            <Link
              href={item.href}
              onClick={onNavigate}
              title={isCollapsed ? t(`nav.${item.labelKey}`) : undefined}
              aria-current={current ? "page" : undefined}
              className={cn(
                ITEM_CLASSES,
                PENDING_CLASSES,
                isCollapsed && "justify-center",
                current && CURRENT_CLASSES,
              )}
            >
              <IconTile icon={look.icon} className={cn("size-8", current ? CURRENT_TILE : look.tile)} />
              {isCollapsed ? null : <span className="truncate">{t(`nav.${item.labelKey}`)}</span>}
              <NavPending isCollapsed={isCollapsed} />
              {item.hasDot && hasUnread ? (
                <span
                  aria-label={t("unreadDot")}
                  className={cn(
                    "size-2 rounded-full bg-brand",
                    isCollapsed ? "absolute top-1 right-1" : "mr-1.5 ml-auto",
                  )}
                />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NavPending({ isCollapsed }: { isCollapsed: boolean }) {
  const t = useTranslations("shell.closed");
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span data-nav-pending className={isCollapsed ? "absolute top-1 right-1" : "mr-1.5 ml-auto"}>
      <Spinner size="sm" aria-label={t("loading")} />
    </span>
  );
}
