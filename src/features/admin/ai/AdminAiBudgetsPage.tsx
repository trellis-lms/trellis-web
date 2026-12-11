"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { AI_VIEWS, AI_ACTIONS, AI_PERIOD } from "@/entities/adminAi/adminAi.constants";
import { aiBudgetTotals } from "@/entities/adminAi/adminAi.preview";
import type { AiCommand } from "@/entities/adminAi/adminAi.types";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { formatNumber } from "@/shared/lib/format";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { WorkspaceScopeFilter } from "../shared/AdminCollection";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { AiActionDialog } from "./AiActionDialog";
import { AiNavigation } from "./AiNavigation";
import { formatAiCost } from "./adminAi.format";

export function AdminAiBudgetsPage() {
  const t = useTranslations("adminAi");
  const tCommon = useTranslations("adminAccess");
  const locale = useLocale();
  const ai = useAdminAi();
  const workspace = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [action, setAction] = useState<AiCommand | null>(null);
  const rows = ai.model.budgets.filter((item) => workspace.inScope(item.scope));
  return (
    <>
      <AdminPreviewScreen
        title={t("views.budgets")}
        description={t("budgetDescription")}
        capability={CAPABILITIES.AI_READ}
      >
        <div className="flex flex-col gap-6">
          <AiNavigation active={AI_VIEWS.BUDGETS} />
          <WorkspaceScopeFilter />
          <p className="text-xs text-fg-muted">{t("period", { period: AI_PERIOD })}</p>
          <ul className="divide-y divide-border rounded-card border border-border bg-surface">
            {rows.map((budget) => {
              const total = aiBudgetTotals(ai.model, budget.id);
              const remaining = Math.max(
                0,
                budget.monthlyLimitCents - total.spentCents - total.reservedCents,
              );
              return (
                <li key={budget.id} className="flex flex-col gap-5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-semibold">{tCommon(`scopes.${budget.scope}`)}</h2>
                    {can(CAPABILITIES.AI_BUDGET_WRITE) ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        label={t("actions.saveBudget")}
                        onClick={() =>
                          setAction({
                            kind: AI_ACTIONS.BUDGET,
                            budgetId: budget.id,
                            monthlyLimitCents: budget.monthlyLimitCents,
                            perRunLimitCents: budget.perRunLimitCents,
                            monthlyUnitLimit: budget.monthlyUnitLimit,
                            expectedRevision: budget.revision,
                            reason: "",
                            confirmed: false,
                          })
                        }
                      />
                    ) : null}
                  </div>
                  <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      [t("fields.monthlyLimit"), budget.monthlyLimitCents],
                      [t("fields.confirmedCost"), total.spentCents],
                      [t("fields.reservedCost"), total.reservedCents],
                      [t("fields.available"), remaining],
                    ].map(([label, value]) => (
                      <div key={String(label)}>
                        <dt className="text-xs text-fg-muted">{label}</dt>
                        <dd className="mt-2 text-xl font-semibold">
                          {typeof value === "number" ? formatAiCost(value, locale) : value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className={remaining === 0 ? "text-sm text-danger" : "text-sm text-fg-muted"}>
                    {t(remaining === 0 ? "exhaustedNote" : "reservationNote")}
                  </p>
                  <p className="text-sm text-fg-muted">
                    {t("perRunSummary", { amount: formatAiCost(budget.perRunLimitCents, locale) })}
                  </p>
                  <AdminTechnicalDetails>
                    <p>{budget.id}</p>
                    <p>
                      {t("fields.unitLimit")}: {formatNumber(budget.monthlyUnitLimit, locale)}
                    </p>
                    <p>
                      {t("resourceUsage", {
                        used: formatNumber(total.usedUnits, locale),
                        reserved: formatNumber(total.reservedUnits, locale),
                      })}
                    </p>
                    <p>
                      {t("fields.policyVersion")}: {formatNumber(budget.revision, locale)}
                    </p>
                  </AdminTechnicalDetails>
                </li>
              );
            })}
          </ul>
          <p className="text-xs leading-relaxed text-fg-muted">{t("costDisclaimer")}</p>
        </div>
      </AdminPreviewScreen>
      {action ? <AiActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
