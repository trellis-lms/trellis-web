"use client";

import { useTranslations } from "next-intl";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import type { NavGroupDef } from "@/shared/navigation/appAreas.types";
import { NavGroups } from "./NavGroups";

/** The sidebar's entries as a panel, for screens without the sidebar. It closes on navigation. */
export function AppMobileNav({
  id,
  groups,
  isOpen,
  onOpenChange,
}: {
  id: string;
  groups: readonly NavGroupDef[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("shell");
  return (
    <MobileNav
      id={id}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      label={t("navLabel")}
      header={t("navLabel")}
      side="end"
    >
      <nav aria-label={t("navLabel")} className="flex flex-col gap-4">
        <NavGroups groups={groups} onNavigate={() => onOpenChange(false)} />
      </nav>
    </MobileNav>
  );
}
