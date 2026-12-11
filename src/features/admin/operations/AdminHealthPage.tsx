"use client";

import { useLocale, useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Selector } from "@astryxdesign/core/Selector";
import { CAPABILITIES, PREVIEW_NOW, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  EVENT_STATES,
  HEALTH_STATES,
  JOB_STATES,
  OPERATIONS_VIEWS,
} from "@/entities/adminOperations/adminOperations.constants";
import { SOURCE_STATES } from "@/entities/adminWorkspace/adminWorkspace.constants";
import type { WorkerHealth } from "@/entities/adminOperations/adminOperations.types";
import { Link } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { WorkspaceScopeFilter } from "../shared/AdminCollection";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { OperationsNavigation } from "./OperationsNavigation";
import { OperationStatus } from "./OperationStatus";

export function AdminHealthPage() {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const operations = useAdminOperations();
  const workspace = useAdminWorkspace();
  const available = workspace.source !== SOURCE_STATES.UNAVAILABLE;
  const events = operations.model.events.filter((item) => workspace.inScope(item.scope));
  const jobs = operations.model.jobs.filter((item) => workspace.inScope(item.scope));
  const workers = operations.model.workers.filter((item) => workspace.inScope(item.scope));
  const degraded = workers.some((item) => item.state !== HEALTH_STATES.HEALTHY);
  const unknown = workers.every((item) => item.state === HEALTH_STATES.UNAVAILABLE);
  const metrics = [
    {
      key: "backlog",
      count: events.filter((item) => item.state === EVENT_STATES.PENDING).length,
      href: ADMIN_PREVIEW_ROUTES.events,
    },
    {
      key: "deadLetters",
      count: events.filter((item) => item.state === EVENT_STATES.DEAD).length,
      href: ADMIN_PREVIEW_ROUTES.deadLetters,
    },
    {
      key: "runningJobs",
      count: jobs.filter((item) => item.state === JOB_STATES.RUNNING || item.state === JOB_STATES.QUEUED)
        .length,
      href: ADMIN_PREVIEW_ROUTES.jobs,
    },
  ] as const;
  const columns: TableColumn<WorkerHealth>[] = [
    {
      key: "feature",
      header: t("product.feature"),
      width: proportional(2),
      renderCell: (row) => (
        <div className="flex flex-col gap-3">
          <strong className="font-medium">{t(`operations.features.${row.feature}`)}</strong>
          <AdminTechnicalDetails>
            <p>{row.name}</p>
            <p>
              {t("operations.lag")}:{" "}
              {row.lag === null ? t("workspace.unavailable") : formatNumber(row.lag, locale)}
            </p>
            <p>
              {t("operations.heartbeat")}:{" "}
              {row.heartbeat ? formatDateTime(row.heartbeat, locale) : t("workspace.unavailable")}
            </p>
          </AdminTechnicalDetails>
        </div>
      ),
    },
    {
      key: "state",
      header: t("fields.state"),
      width: proportional(2),
      renderCell: (row) => <OperationStatus state={row.state} />,
    },
    {
      key: "impact",
      header: t("product.impact"),
      width: proportional(3),
      renderCell: (row) =>
        t(
          row.state === HEALTH_STATES.HEALTHY
            ? "operations.healthyHint"
            : row.state === HEALTH_STATES.UNAVAILABLE
              ? "operations.unknownImpact"
              : `operations.impacts.${row.feature}`,
        ),
    },
    {
      key: "action",
      header: t("product.nextAction"),
      width: proportional(2),
      renderCell: (row) =>
        row.state === HEALTH_STATES.HEALTHY ? (
          t("operations.noAction")
        ) : (
          <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.projections}>
            {t("operations.checkSync")}
          </Link>
        ),
    },
  ];
  return (
    <AdminPreviewScreen
      title={t("operations.views.health")}
      description={t("operations.healthDescription")}
      capability={CAPABILITIES.OPERATIONS_READ}
      empty={workers.length === 0}
    >
      <div className="flex flex-col gap-6">
        <OperationsNavigation active={OPERATIONS_VIEWS.HEALTH} />
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkspaceScopeFilter />
          <details className="rounded-control border border-border bg-surface p-3">
            <summary className="cursor-pointer text-sm">{t("product.demoData")}</summary>
            <div className="mt-3">
              <Selector
                label={t("overview.source")}
                value={workspace.source}
                options={Object.values(SOURCE_STATES).map((value) => ({
                  value,
                  label: t(`sourceStates.${value}`),
                }))}
                onChange={(value) => {
                  const source = Object.values(SOURCE_STATES).find((item) => item === value);
                  if (source) {
                    workspace.setSource(source);
                  }
                }}
              />
            </div>
          </details>
        </div>
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-5"
        >
          <OperationStatus
            state={
              !available || unknown
                ? HEALTH_STATES.UNAVAILABLE
                : degraded
                  ? HEALTH_STATES.DEGRADED
                  : HEALTH_STATES.HEALTHY
            }
          />
          <p className="text-xs text-fg-muted">
            {t("overview.asOf", {
              date: formatDateTime(PREVIEW_NOW, locale),
              state: t(`sourceStates.${workspace.source}`),
            })}
          </p>
        </div>
        {workspace.source !== SOURCE_STATES.CURRENT ? (
          <p className="rounded-control bg-warning-subtle p-4 text-sm">
            {t(available ? "overview.staleNote" : "overview.unavailableNote")}
          </p>
        ) : null}
        <dl className="grid gap-4 sm:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.key} className="rounded-card border border-border bg-surface p-5">
              <dt className="text-sm text-fg-muted">{t(`operations.metrics.${metric.key}`)}</dt>
              <dd className="mt-3 text-3xl font-semibold">
                {available ? (
                  <Link href={metric.href} className="text-fg-brand">
                    {formatNumber(metric.count, locale)}
                  </Link>
                ) : (
                  t("workspace.unavailable")
                )}
              </dd>
            </div>
          ))}
        </dl>
        <section className="flex min-w-0 flex-col gap-4">
          <h2 className="text-base font-semibold">{t("operations.consumers")}</h2>
          {available ? (
            <div className="rounded-control border border-border bg-surface">
              <Table data={workers} columns={columns} idKey={ROW_ID_KEY} />
            </div>
          ) : (
            <p className="text-sm text-fg-muted">{t("workspace.unavailable")}</p>
          )}
        </section>
        <p className="text-xs leading-relaxed text-fg-muted">{t("operations.healthNote")}</p>
      </div>
    </AdminPreviewScreen>
  );
}
