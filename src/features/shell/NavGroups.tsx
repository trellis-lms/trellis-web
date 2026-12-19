"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { ChevronDown } from "@/ui/icons/lucide";
import { ACCOUNT_NAV_ITEM } from "@/shared/navigation/appAreas";
import type { NavGroupDef, NavItemDef } from "@/shared/navigation/appAreas.types";
import { isNavItemCurrent } from "@/shared/navigation/appAreas.utils";
import { cn } from "@/ui/lib/cn";
import { NAV_ICONS } from "./navIcons";

/** Shared by the sidebar and the phone panel, so both rows keep the same metrics. */
const ITEM_CLASSES =
  "flex w-full shrink-0 items-center gap-3 rounded-control px-3 py-2.5 text-sm whitespace-nowrap text-fg-muted transition-colors duration-fast ease-standard hover:bg-surface-hover hover:text-fg";
const CURRENT_CLASSES = "bg-info-subtle font-medium text-fg-brand hover:bg-info-subtle hover:text-fg-brand";
const HEADING_CLASSES = "border-t border-border pt-4 pb-1 text-xs text-fg-subtle";
const TOGGLE_CLASSES =
  "flex w-full items-center justify-between gap-2 rounded-control px-3 py-1 text-xs text-fg-subtle transition-colors duration-fast ease-standard hover:bg-surface-hover hover:text-fg";

type ListProps = {
  items: readonly NavItemDef[];
  isCollapsed: boolean;
  onNavigate?: (() => void) | undefined;
};

/**
 * The area's groups, then the account entry every area carries in its own footer group, so
 * opening the account never changes the sidebar.
 */
export function NavGroups({
  groups,
  isCollapsed = false,
  onNavigate,
}: {
  groups: readonly NavGroupDef[];
  isCollapsed?: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations("shell");
  const all: readonly NavGroupDef[] = [...groups, { titleKey: null, items: [ACCOUNT_NAV_ITEM] }];

  return (
    <>
      {all.map((group, index) =>
        group.titleKey && group.foldable && !isCollapsed ? (
          <FoldableGroup
            key={group.titleKey}
            title={t(`groups.${group.titleKey}`)}
            items={group.items}
            onNavigate={onNavigate}
          />
        ) : (
          <div key={group.titleKey ?? index} className="flex flex-col gap-1">
            {group.titleKey ? (
              <h2 className={cn(HEADING_CLASSES, !isCollapsed && "px-3")}>
                {isCollapsed ? null : t(`groups.${group.titleKey}`)}
              </h2>
            ) : index > 0 ? (
              <div className="border-t border-border" />
            ) : null}
            <NavList items={group.items} isCollapsed={isCollapsed} onNavigate={onNavigate} />
          </div>
        ),
      )}
    </>
  );
}

function FoldableGroup({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: readonly NavItemDef[];
  onNavigate?: (() => void) | undefined;
}) {
  const pathname = usePathname();
  const holdsCurrent = items.some((item) => isNavItemCurrent(pathname, item));
  const [open, setOpen] = useState(holdsCurrent);
  const shown = open || holdsCurrent;
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-3">
      <button type="button" aria-expanded={shown} onClick={() => setOpen(!shown)} className={TOGGLE_CLASSES}>
        <span>{title}</span>
        <Icon
          icon={ChevronDown}
          size="sm"
          className={cn("transition-transform duration-fast", !shown && "-rotate-90")}
        />
      </button>
      {shown ? <NavList items={items} isCollapsed={false} onNavigate={onNavigate} /> : null}
    </div>
  );
}

function NavList({ items, isCollapsed, onNavigate }: ListProps) {
  const t = useTranslations("shell");
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const current = isNavItemCurrent(pathname, item);
        return (
          <li key={`${item.href}-${item.labelKey}`}>
            <Link
              href={item.href}
              onClick={onNavigate}
              title={isCollapsed ? t(`nav.${item.labelKey}`) : undefined}
              aria-current={current ? "page" : undefined}
              className={cn(ITEM_CLASSES, isCollapsed && "justify-center px-0", current && CURRENT_CLASSES)}
            >
              <Icon icon={NAV_ICONS[item.icon]} size="md" />
              {isCollapsed ? null : <span className="truncate">{t(`nav.${item.labelKey}`)}</span>}
              {item.hasDot && !isCollapsed ? (
                <span className="ml-auto size-1.5 rounded-full bg-brand" />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
