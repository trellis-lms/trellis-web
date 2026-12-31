"use client";

import { useTranslations } from "next-intl";
import type { AreaId, NavActionId, NavGroupDef } from "@/shared/navigation/appAreas.types";
import { MenuDrawer } from "@/ui/layout/MenuDrawer";
import { NavGroups } from "./NavGroups";

/** The sidebar's entries as a panel, for screens without the sidebar. It closes on navigation. */
export function AppMobileNav({
  id,
  area,
  groups,
  isOpen,
  onOpenChange,
  onAction,
}: {
  id: string;
  area: AreaId;
  groups: readonly NavGroupDef[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: NavActionId) => void;
}) {
  const t = useTranslations("shell");
  const title = t(`areas.${area}`);
  return (
    <MenuDrawer id={id} title={title} isOpen={isOpen} onOpenChange={onOpenChange}>
      <nav aria-label={title} className="flex flex-col gap-4">
        <NavGroups area={area} groups={groups} onNavigate={() => onOpenChange(false)} onAction={onAction} />
      </nav>
    </MenuDrawer>
  );
}
