"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { AI_VIEWS, AI_ACTIONS } from "@/entities/adminAi/adminAi.constants";
import type { AiCommand } from "@/entities/adminAi/adminAi.types";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { AiActionDialog } from "./AiActionDialog";
import { cn } from "@/ui/lib/cn";
const ITEMS = [
  { key: AI_VIEWS.PROVIDERS, href: ADMIN_PREVIEW_ROUTES.aiProviders },
  { key: AI_VIEWS.BUDGETS, href: ADMIN_PREVIEW_ROUTES.aiBudgets },
  { key: AI_VIEWS.USAGE, href: ADMIN_PREVIEW_ROUTES.aiUsage },
  { key: AI_VIEWS.RUNS, href: ADMIN_PREVIEW_ROUTES.aiRuns },
] as const;
export function AiNavigation({ active }: { active: (typeof ITEMS)[number]["key"] }) {
  const t = useTranslations("adminAi");
  const { model } = useAdminAi();
  const { can } = useAdminPreview();
  const [action, setAction] = useState<AiCommand | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <nav aria-label={t("navigation")} className="flex flex-wrap gap-2">
          {ITEMS.map((item) => (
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
        {can(CAPABILITIES.AI_STOP) ? (
          <Button
            size="sm"
            variant={model.paused ? "secondary" : "destructive"}
            label={t(model.paused ? "actions.resumeAi" : "actions.pauseAi")}
            onClick={() =>
              setAction({
                kind: model.paused ? AI_ACTIONS.RESUME : AI_ACTIONS.PAUSE,
                expectedRevision: model.controlRevision,
                reason: "",
                confirmed: false,
              })
            }
          />
        ) : null}
      </div>
      {model.paused ? (
        <p role="status" className="rounded-control bg-warning-subtle p-4 text-sm">
          {t("pausedNote")}
        </p>
      ) : null}
      {action ? <AiActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </div>
  );
}
