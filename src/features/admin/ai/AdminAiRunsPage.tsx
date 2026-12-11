"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import {
  AI_VIEWS,
  AI_ACTIONS,
  AI_LEDGER_STATES,
  AI_MAX_ATTEMPTS,
  AI_RUN_STATES,
  AI_WORKLOADS,
} from "@/entities/adminAi/adminAi.constants";
import { AI_MODELS } from "@/entities/adminAi/adminAi.fixtures";
import { activeAiRun } from "@/entities/adminAi/adminAi.preview";
import type { AiCommand, AiRun } from "@/entities/adminAi/adminAi.types";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { AiActionDialog } from "./AiActionDialog";
import { AiNavigation } from "./AiNavigation";
import { AiStatus } from "./AiStatus";
import { formatAiCost } from "./adminAi.format";

const COMPLETED_PROGRESS = 100;
export function AdminAiRunsPage({ runId }: { runId?: string }) {
  const t = useTranslations("adminAi");
  const tCommon = useTranslations("adminAccess");
  const tContent = useTranslations("adminContent");
  const locale = useLocale();
  const ai = useAdminAi();
  const content = useAdminContent();
  const workspace = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [state, setState] = useState<string>(FILTER_ALL);
  const [action, setAction] = useState<AiCommand | null>(null);
  const run = ai.model.runs.find((item) => item.id === runId && workspace.inScope(item.scope));
  const sourceAllowed = Boolean(run && content.canUseSource(run.datasetId, run.datasetVersion, run.scope));
  const source = content.model.datasets.find(
    (item) => item.id === run?.datasetId && workspace.inScope(item.scope),
  );
  const usage = ai.model.usage.find((item) => item.runId === runId);
  const rows = ai.model.runs.filter(
    (item) => workspace.inScope(item.scope) && (state === FILTER_ALL || state === item.state),
  );
  const command = (
    kind:
      | typeof AI_ACTIONS.RETRY
      | typeof AI_ACTIONS.CANCEL
      | typeof AI_ACTIONS.START
      | typeof AI_ACTIONS.COMPLETE
      | typeof AI_ACTIONS.FAIL
      | typeof AI_ACTIONS.RECONCILE,
    id: string,
  ) => setAction({ kind, runId: id, reason: "", confirmed: false });
  const columns: TableColumn<AiRun>[] = [
    {
      key: "title",
      header: t("fields.task"),
      width: proportional(3),
      renderCell: (row) => (
        <Link href={ADMIN_PREVIEW_ROUTES.aiRun(row.id)} className="font-medium text-fg-brand">
          {row.title}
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
      header: tCommon("fields.state"),
      width: proportional(2),
      renderCell: (row) => <AiStatus state={row.state} />,
    },
    {
      key: "createdAt",
      header: tCommon("fields.created"),
      width: proportional(2),
      renderCell: (row) => formatDateTime(row.createdAt, locale),
    },
  ];
  return (
    <>
      {runId ? (
        <AdminPreviewScreen
          title={run?.title ?? t("views.runs")}
          description={t("runDescription")}
          capability={CAPABILITIES.AI_READ}
          missing={!run}
        >
          {run ? (
            <div className="flex flex-col gap-6">
              <AiNavigation active={AI_VIEWS.RUNS} />
              {!sourceAllowed ? (
                <p className="rounded-control bg-warning-subtle p-4 text-sm">{tContent("sourceBlocked")}</p>
              ) : null}
              {source && can(CAPABILITIES.DATASETS_READ) ? (
                <Link
                  href={ADMIN_PREVIEW_ROUTES.dataset(source.id)}
                  className="text-sm font-medium text-fg-brand"
                >
                  {source.title}
                </Link>
              ) : null}
              <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <AiStatus state={run.state} />
                  <p className="text-xs text-fg-muted">
                    {tCommon("form.scopeSummary", { scope: tCommon(`scopes.${run.scope}`) })}
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-fg-muted">{t(`runGuidance.${run.state}`)}</p>
                {run.state === AI_RUN_STATES.RUNNING || run.state === AI_RUN_STATES.COMPLETED ? (
                  <ProgressBar
                    label={t("progress")}
                    isIndeterminate={run.state === AI_RUN_STATES.RUNNING}
                    value={run.state === AI_RUN_STATES.COMPLETED ? COMPLETED_PROGRESS : 0}
                    variant={run.state === AI_RUN_STATES.COMPLETED ? "success" : "accent"}
                  />
                ) : null}
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-fg-muted">{t("fields.service")}</dt>
                    <dd className="mt-2 text-sm">
                      {ai.model.providers.find((item) => item.id === run.providerId)?.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-fg-muted">{t("fields.model")}</dt>
                    <dd className="mt-2 text-sm">
                      {AI_MODELS.find((item) => item.id === run.modelId)?.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-fg-muted">{t("fields.confirmedCost")}</dt>
                    <dd className="mt-2 text-sm">
                      {usage?.actualCents === null || usage?.actualCents === undefined
                        ? t("awaitingCost")
                        : formatAiCost(usage.actualCents, locale)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-fg-muted">{t("fields.reservedCost")}</dt>
                    <dd className="mt-2 text-sm">
                      {usage ? formatAiCost(usage.reservedCents, locale) : tCommon("workspace.unavailable")}
                    </dd>
                  </div>
                </dl>
                <p className="text-xs text-fg-muted">
                  {t("attempts", {
                    current: formatNumber(run.attempt, locale),
                    max: formatNumber(AI_MAX_ATTEMPTS, locale),
                  })}
                </p>
                <div className="flex flex-wrap gap-3">
                  {can(CAPABILITIES.AI_RUN_WRITE) && activeAiRun(run) ? (
                    <Button
                      variant="destructive"
                      label={t("actions.cancelRun")}
                      onClick={() => command(AI_ACTIONS.CANCEL, run.id)}
                    />
                  ) : null}
                  {can(CAPABILITIES.AI_RUN_WRITE) &&
                  (run.state === AI_RUN_STATES.FAILED || run.state === AI_RUN_STATES.CANCELLED) &&
                  usage?.state === AI_LEDGER_STATES.RECONCILED &&
                  run.attempt < AI_MAX_ATTEMPTS ? (
                    <Button
                      variant="primary"
                      label={t("actions.retryRun")}
                      onClick={() => command(AI_ACTIONS.RETRY, run.id)}
                    />
                  ) : null}
                </div>
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("timeline")}</h2>
                <ol className="mt-4 flex flex-col divide-y divide-border">
                  {run.timeline.map((entry, index) => (
                    <li
                      key={`${entry.step}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <span>{t(`timelineSteps.${entry.step}`)}</span>
                      <time className="text-xs text-fg-muted" dateTime={entry.at}>
                        {formatDateTime(entry.at, locale)}
                      </time>
                    </li>
                  ))}
                </ol>
              </section>
              {run.output && sourceAllowed ? (
                <section className="rounded-card border border-border bg-surface p-5">
                  <h2 className="text-base font-semibold">{t("draftTitle")}</h2>
                  <p className="mt-3 rounded-control bg-warning-subtle p-3 text-sm">{t("draftNote")}</p>
                  {run.workload !== AI_WORKLOADS.QUESTIONS || can(CAPABILITIES.QUESTION_ANSWERS) ? (
                    <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap">{run.output}</p>
                  ) : (
                    <p className="mt-4 text-sm text-fg-muted">{tContent("answersRestricted")}</p>
                  )}
                </section>
              ) : null}
              {run.toolCalls.length && sourceAllowed ? (
                <section className="rounded-card border border-border bg-surface p-5">
                  <h2 className="text-base font-semibold">{t("approvedEvidence")}</h2>
                  <ul className="mt-4 divide-y divide-border">
                    {run.toolCalls.map((tool) => (
                      <li key={tool.name} className="flex flex-col gap-2 py-3">
                        <p className="text-sm font-medium">{t(`tools.${tool.name}`)}</p>
                        <p className="text-sm text-fg-muted">{tool.evidence}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              <AdminTechnicalDetails>
                <p>
                  {run.id} · {run.correlationId}
                </p>
                <p>
                  {t("fields.source")}: {run.datasetId}
                </p>
                <p>
                  {t("fields.promptVersion")}: {formatNumber(run.promptVersion, locale)}
                </p>
                <p>
                  {t("fields.toolVersion")}: {formatNumber(run.toolVersion, locale)}
                </p>
                <p>{t("privacyNote")}</p>
              </AdminTechnicalDetails>
              {(can(CAPABILITIES.AI_RUN_WRITE) && activeAiRun(run)) ||
              (can(CAPABILITIES.AI_BUDGET_WRITE) &&
                run.state === AI_RUN_STATES.CANCELLED &&
                usage?.state === AI_LEDGER_STATES.PENDING) ? (
                <details className="rounded-control border border-border bg-warning-subtle p-5">
                  <summary className="cursor-pointer text-sm font-medium">
                    {tCommon("product.demoData")}
                  </summary>
                  <p className="mt-3 text-sm text-fg-muted">{t("simulationNote")}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {can(CAPABILITIES.AI_RUN_WRITE)
                      ? (run.state === AI_RUN_STATES.QUEUED
                          ? [AI_ACTIONS.START]
                          : run.state === AI_RUN_STATES.RUNNING
                            ? [AI_ACTIONS.COMPLETE, AI_ACTIONS.FAIL]
                            : []
                        ).map((kind) => (
                          <Button
                            key={kind}
                            variant="secondary"
                            label={t(`actions.${kind}`)}
                            onClick={() => command(kind, run.id)}
                          />
                        ))
                      : null}
                    {can(CAPABILITIES.AI_BUDGET_WRITE) &&
                    run.state === AI_RUN_STATES.CANCELLED &&
                    usage?.state === AI_LEDGER_STATES.PENDING ? (
                      <Button
                        variant="secondary"
                        label={t("actions.reconcileUsage")}
                        onClick={() => command(AI_ACTIONS.RECONCILE, run.id)}
                      />
                    ) : null}
                  </div>
                </details>
              ) : null}
              <section>
                <h2 className="text-base font-semibold">{t("relatedAttempts")}</h2>
                <ul className="mt-3 divide-y divide-border">
                  {ai.model.runs
                    .filter(
                      (item) =>
                        item.id !== run.id &&
                        (item.id === (run.parentRunId ?? run.id) ||
                          item.parentRunId === (run.parentRunId ?? run.id)),
                    )
                    .map((item) => (
                      <li key={item.id} className="flex flex-wrap justify-between gap-3 py-3">
                        <Link href={ADMIN_PREVIEW_ROUTES.aiRun(item.id)} className="text-sm text-fg-brand">
                          {t("attemptLabel", { count: formatNumber(item.attempt, locale) })}
                        </Link>
                        <AiStatus state={item.state} />
                      </li>
                    ))}
                </ul>
              </section>
            </div>
          ) : null}
        </AdminPreviewScreen>
      ) : (
        <AdminCollection
          title={t("views.runs")}
          description={t("runDescription")}
          capability={CAPABILITIES.AI_READ}
          rows={rows}
          columns={columns}
          searchText={(row) => row.title}
          filters={
            <Selector
              label={tCommon("fields.state")}
              value={state}
              onChange={setState}
              options={[
                { value: FILTER_ALL, label: tCommon("workspace.all") },
                ...Object.values(AI_RUN_STATES).map((value) => ({ value, label: t(`states.${value}`) })),
              ]}
            />
          }
        >
          <AiNavigation active={AI_VIEWS.RUNS} />
          <p className="text-sm text-fg-muted">{t("draftNote")}</p>
        </AdminCollection>
      )}
      {action ? <AiActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
