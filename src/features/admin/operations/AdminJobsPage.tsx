"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import {
  JOB_STATES,
  JOB_STEPS,
  OPERATIONS_VIEWS,
  RECOVERY_KINDS,
} from "@/entities/adminOperations/adminOperations.constants";
import type { JobTransition, RecoveryJob } from "@/entities/adminOperations/adminOperations.types";
import { recoveryCapability } from "@/entities/adminOperations/adminOperations.preview";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { OperationsNavigation } from "./OperationsNavigation";
import { OperationStatus } from "./OperationStatus";
import { RecoveryDialog } from "./RecoveryDialog";

export function AdminJobsPage({ jobId }: { jobId?: string }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const operations = useAdminOperations();
  const workspace = useAdminWorkspace();
  const preview = useAdminPreview();
  const [state, setState] = useState<string>(FILTER_ALL);
  const [action, setAction] = useState<JobTransition | null>(null);
  const job = operations.model.jobs.find((item) => item.id === jobId && workspace.inScope(item.scope));
  const rows = operations.model.jobs.filter(
    (item) => workspace.inScope(item.scope) && (state === FILTER_ALL || item.state === state),
  );
  const jobLabel = (row: RecoveryJob) =>
    row.kind === RECOVERY_KINDS.REPLAY
      ? t("operations.kinds.replay")
      : t(`operations.featureActions.${row.feature}`);
  const columns: TableColumn<RecoveryJob>[] = [
    {
      key: "id",
      header: t("operations.job"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.job(row.id)}>
          {t(`operations.features.${row.feature}`)}
        </Link>
      ),
    },
    {
      key: "kind",
      header: t("workspace.action"),
      width: proportional(2),
      renderCell: jobLabel,
    },
    {
      key: "state",
      header: t("fields.state"),
      width: proportional(2),
      renderCell: (row) => <OperationStatus state={row.state} />,
    },
    {
      key: "createdAt",
      header: t("fields.created"),
      width: proportional(2),
      renderCell: (row) => formatDateTime(row.createdAt, locale),
    },
  ];
  return (
    <>
      {jobId ? (
        <AdminPreviewScreen
          title={job ? t(`operations.features.${job.feature}`) : t("operations.job")}
          capability={CAPABILITIES.OPERATIONS_READ}
          missing={!job}
          description={t("operations.jobDescription")}
        >
          {job ? (
            <div className="flex flex-col gap-6">
              <OperationsNavigation active={OPERATIONS_VIEWS.JOBS} />
              <section className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{jobLabel(job)}</h2>
                  <OperationStatus state={job.state} />
                </div>
                <ProgressBar
                  label={t("operations.progress")}
                  value={job.progress}
                  hasValueLabel
                  variant={
                    job.state === JOB_STATES.FAILED
                      ? "error"
                      : job.state === JOB_STATES.SUCCEEDED
                        ? "success"
                        : "accent"
                  }
                />
                <p className="text-sm text-fg-muted">{job.reason}</p>
                <Link
                  className="text-sm font-medium text-fg-brand"
                  href={
                    job.kind === RECOVERY_KINDS.REPLAY
                      ? ADMIN_PREVIEW_ROUTES.event(job.target)
                      : ADMIN_PREVIEW_ROUTES.projections
                  }
                >
                  {t(`operations.features.${job.feature}`)}
                </Link>
                <p className="text-sm text-fg-muted">{t(`operations.jobGuidance.${job.state}`)}</p>
                <AdminTechnicalDetails>
                  <p>
                    {job.id} · {job.target}
                  </p>
                  <p className="font-mono text-xs break-all">{job.correlationId}</p>
                </AdminTechnicalDetails>
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("operations.timeline")}</h2>
                <ol className="mt-4 grid gap-4 sm:grid-cols-3">
                  {[
                    [t("operations.states.queued"), job.createdAt],
                    [t("operations.states.running"), job.startedAt],
                    [t("operations.finished"), job.finishedAt],
                  ].map(([label, at]) => (
                    <li key={label} className="border-l-2 border-border pl-4">
                      <p className="text-sm font-medium">{label}</p>
                      <p className="mt-1 text-xs text-fg-muted">
                        {at ? formatDateTime(at, locale) : t("announcement.notYet")}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
              {preview.can(recoveryCapability(job.kind)) &&
              (job.state === JOB_STATES.QUEUED || job.state === JOB_STATES.RUNNING) ? (
                <details className="rounded-control border border-border bg-warning-subtle p-5">
                  <summary className="cursor-pointer text-sm font-medium">
                    {t("operations.workerSimulation")}
                  </summary>
                  <p className="mt-2 text-sm text-fg-muted">{t("operations.simulationHint")}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {(job.state === JOB_STATES.QUEUED
                      ? [JOB_STEPS.START]
                      : [JOB_STEPS.SUCCEED, JOB_STEPS.FAIL]
                    ).map((step) => (
                      <Button
                        key={step}
                        variant={step === JOB_STEPS.FAIL ? "secondary" : "primary"}
                        label={t(`operations.steps.${step}`)}
                        onClick={() => setAction({ jobId: job.id, step, reason: "", confirmed: false })}
                      />
                    ))}
                  </div>
                </details>
              ) : null}
              <section>
                <h2 className="text-base font-semibold">{t("operations.history")}</h2>
                <ul className="mt-4 divide-y divide-border">
                  {operations.model.audit
                    .filter((entry) => entry.target === job.id)
                    .map((entry) => (
                      <li key={entry.id} className="flex flex-col gap-2 py-3 text-sm">
                        <p className="font-medium">{t(`operations.auditActions.${entry.action}`)}</p>
                        <p className="text-fg-muted">{entry.reason}</p>
                        <p className="text-xs text-fg-subtle">{formatDateTime(entry.at, locale)}</p>
                      </li>
                    ))}
                </ul>
                {preview.can(CAPABILITIES.AUDIT_READ) ? (
                  <Link className="mt-3 inline-flex text-sm text-fg-brand" href={ADMIN_ROUTES.audit}>
                    {t("workspace.openAudit")}
                  </Link>
                ) : null}
              </section>
            </div>
          ) : null}
        </AdminPreviewScreen>
      ) : (
        <AdminCollection
          title={t("operations.views.jobs")}
          description={t("operations.jobDescription")}
          capability={CAPABILITIES.OPERATIONS_READ}
          rows={rows}
          columns={columns}
          searchText={(row) =>
            `${t(`operations.features.${row.feature}`)} ${row.target} ${row.kind} ${row.reason} ${row.correlationId}`
          }
          filters={
            <Selector
              label={t("fields.state")}
              value={state}
              onChange={setState}
              options={[
                { value: FILTER_ALL, label: t("workspace.all") },
                ...Object.values(JOB_STATES).map((value) => ({
                  value,
                  label: t(`operations.states.${value}`),
                })),
              ]}
            />
          }
        >
          <OperationsNavigation active={OPERATIONS_VIEWS.JOBS} />
        </AdminCollection>
      )}
      {action ? <RecoveryDialog action={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
