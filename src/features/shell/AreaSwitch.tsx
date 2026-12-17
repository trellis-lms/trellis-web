"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AreaDef, AreaId } from "@/shared/navigation/appAreas.types";
import { landingOfArea, type NavContext } from "@/shared/navigation/appAreas.utils";
import { cn } from "@/ui/lib/cn";
import { useGuardedNavigate } from "./navigation";

/** The areas this user may enter and that are released. One area means nothing to switch to. */
export function AreaSwitch({
  area,
  areas,
  context,
  isStacked = false,
  onNavigate,
}: {
  area: AreaId;
  areas: readonly AreaDef[];
  context: NavContext;
  isStacked?: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations("shell");
  const navigate = useGuardedNavigate();
  if (areas.length < 2) return null;

  return (
    <nav
      aria-label={t("areaSwitch")}
      className={cn(
        "rounded-control border border-border p-1",
        isStacked ? "mb-4 flex gap-1" : "mr-1 hidden gap-1 sm:flex",
      )}
    >
      {areas.map((item) => {
        const href = landingOfArea(item, context);
        return (
          <Link
            key={item.id}
            href={href}
            aria-current={item.id === area ? "page" : undefined}
            onClick={(event) => {
              onNavigate?.();
              if (
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.button === 0
              ) {
                event.preventDefault();
                navigate(href);
              }
            }}
            className={cn(
              "rounded-control px-3 py-1.5 text-center text-xs",
              isStacked && "flex-1",
              item.id === area
                ? "bg-info-subtle font-medium text-fg-brand"
                : "text-fg-muted hover:bg-surface-hover",
            )}
          >
            {t(`areas.${item.id}`)}
          </Link>
        );
      })}
    </nav>
  );
}
