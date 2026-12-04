"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { OPERATIONS_VIEWS } from "@/entities/adminOperations/adminOperations.constants";
import type { OperationsView } from "@/entities/adminOperations/adminOperations.types";
import { cn } from "@/ui/lib/cn";

const DESTINATIONS = [
  { key: OPERATIONS_VIEWS.EVENTS, href: ADMIN_PREVIEW_ROUTES.events },
  { key: OPERATIONS_VIEWS.DLQ, href: ADMIN_PREVIEW_ROUTES.deadLetters },
  { key: OPERATIONS_VIEWS.JOBS, href: ADMIN_PREVIEW_ROUTES.jobs },
  { key: OPERATIONS_VIEWS.HEALTH, href: ADMIN_PREVIEW_ROUTES.health },
  { key: OPERATIONS_VIEWS.PROJECTIONS, href: ADMIN_PREVIEW_ROUTES.projections },
] as const;

export function OperationsNavigation({ active }: { active: OperationsView }) {
  const t = useTranslations("adminAccess.operations");
  return (
    <nav aria-label={t("navigation")} className="flex flex-wrap gap-2 border-b border-border pb-4">
      {DESTINATIONS.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={active === item.key ? "page" : undefined}
          className={cn(
            "rounded-control px-3 py-2 text-sm text-fg-muted hover:bg-surface-hover",
            active === item.key && "bg-info-subtle font-medium text-fg-brand",
          )}
        >
          {t(`views.${item.key}`)}
        </Link>
      ))}
    </nav>
  );
}
