"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Selector } from "@astryxdesign/core/Selector";
import { Link } from "@/i18n/navigation";
import { AI_VIEWS, AI_WORKLOADS } from "@/entities/adminAi/adminAi.constants";
import type { AiUsageEntry } from "@/entities/adminAi/adminAi.types";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { AiNavigation } from "./AiNavigation";
import { AiStatus } from "./AiStatus";
import { formatAiCost } from "./adminAi.format";

export function AdminAiUsagePage() {
  const t = useTranslations("adminAi");
  const tCommon = useTranslations("adminAccess");
  const locale = useLocale();
  const ai = useAdminAi();
  const workspace = useAdminWorkspace();
  const [workload, setWorkload] = useState<string>(FILTER_ALL);
  const permitted = ai.model.usage.filter((item) => workspace.inScope(item.scope));
  const rows = permitted.filter((item) => workload === FILTER_ALL || item.workload === workload);
  const runTitle = (row: AiUsageEntry) =>
    ai.model.runs.find((item) => item.id === row.runId)?.title ?? t("views.runs");
  const columns: TableColumn<AiUsageEntry>[] = [
    {
      key: "runId",
      header: t("fields.task"),
      width: proportional(3),
      renderCell: (row) => (
        <Link href={ADMIN_PREVIEW_ROUTES.aiRun(row.runId)} className="font-medium text-fg-brand">
          {runTitle(row)}
        </Link>
      ),
    },
    {
      key: "workload",
      header: t("fields.workload"),
      width: proportional(2),
      renderCell: (row) => t(`workloads.${row.workload}`),
    },
    {
      key: "state",
      header: t("fields.billing"),
      width: proportional(2),
      renderCell: (row) => <AiStatus state={row.state} />,
    },
    {
      key: "actualCents",
      header: t("fields.confirmedCost"),
      width: proportional(1),
      renderCell: (row) =>
        row.actualCents === null ? t("awaitingCost") : formatAiCost(row.actualCents, locale),
    },
    {
      key: "reservedCents",
      header: t("fields.reservedCost"),
      width: proportional(1),
      renderCell: (row) => formatAiCost(row.reservedCents, locale),
    },
    {
      key: "at",
      header: tCommon("workspace.time"),
      width: proportional(2),
      renderCell: (row) => (
        <div className="flex flex-col gap-2">
          <p>{formatDateTime(row.at, locale)}</p>
          <AdminTechnicalDetails>
            <p>{row.id}</p>
            <p>{ai.model.providers.find((item) => item.id === row.providerId)?.name}</p>
            <p>{row.actualUnits === null ? t("awaitingCost") : formatNumber(row.actualUnits, locale)}</p>
          </AdminTechnicalDetails>
        </div>
      ),
    },
  ];
  return (
    <AdminCollection
      title={t("views.usage")}
      description={t("usageDescription")}
      capability={CAPABILITIES.AI_READ}
      rows={rows}
      columns={columns}
      searchText={runTitle}
      filters={
        <Selector
          label={t("fields.workload")}
          value={workload}
          onChange={setWorkload}
          options={[
            { value: FILTER_ALL, label: tCommon("workspace.all") },
            ...Object.values(AI_WORKLOADS).map((value) => ({ value, label: t(`workloads.${value}`) })),
          ]}
        />
      }
    >
      <AiNavigation active={AI_VIEWS.USAGE} />
      <dl className="grid gap-3 sm:grid-cols-2">
        {Object.values(AI_WORKLOADS).map((key) => (
          <div key={key} className="rounded-card border border-border bg-surface p-4">
            <dt className="text-sm text-fg-muted">{t(`workloads.${key}`)}</dt>
            <dd className="mt-2 text-2xl font-semibold">
              {formatAiCost(
                rows
                  .filter((row) => row.workload === key)
                  .reduce((sum, row) => sum + (row.actualCents ?? 0), 0),
                locale,
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs leading-relaxed text-fg-muted">{t("reservationNote")}</p>
    </AdminCollection>
  );
}
