"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { GraduationCap, PanelLeftClose, PanelLeftOpen } from "@/ui/icons/lucide";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import type { AreaId, NavGroupDef } from "@/shared/navigation/appAreas.types";
import { cn } from "@/ui/lib/cn";
import { NavGroups } from "./NavGroups";

/** Wide screens only: below `xl` the same entries open from the top bar's menu. */
export function AppSidebar({
  area,
  groups,
  isCollapsed,
  onToggle,
}: {
  area: AreaId;
  groups: readonly NavGroupDef[];
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("shell");
  return (
    <aside
      className={cn(
        "sticky top-3 hidden h-[calc(100dvh-1.5rem)] shrink-0 flex-col gap-3 px-2 pb-2 transition-[width] duration-normal ease-standard xl:flex",
        isCollapsed ? "w-16" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex min-h-14 shrink-0 items-center gap-2.5 px-1",
          isCollapsed && "flex-col gap-2 py-2",
        )}
      >
        <Link href={SITE_ROUTES.home} className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-control bg-info-subtle text-fg-brand">
            <Icon icon={GraduationCap} size="md" />
          </span>
          {isCollapsed ? null : <span className="truncate text-lg font-semibold text-fg">{t("brand")}</span>}
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={isCollapsed ? t("expand") : t("collapse")}
          aria-expanded={!isCollapsed}
          className="ml-auto grid size-8 shrink-0 place-items-center rounded-control text-fg-subtle hover:bg-surface-hover hover:text-fg"
        >
          <Icon icon={isCollapsed ? PanelLeftOpen : PanelLeftClose} size="sm" />
        </button>
      </div>
      <nav aria-label={t("navLabel")} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto">
        <NavGroups area={area} groups={groups} isCollapsed={isCollapsed} />
      </nav>
    </aside>
  );
}
