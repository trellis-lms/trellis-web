"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  CONTENT_ACTIONS,
  CONTENT_VIEWS,
  RIGHTS_STATES,
} from "@/entities/adminContent/adminContent.constants";
import { datasetRightsApproved } from "@/entities/adminContent/adminContent.preview";
import type { ContentCommand, Dataset } from "@/entities/adminContent/adminContent.types";
import { RECOVERY_KINDS } from "@/entities/adminOperations/adminOperations.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { RecoveryDialog } from "../operations/RecoveryDialog";
import { ContentNavigation } from "./ContentNavigation";
import { ContentStatus } from "./ContentStatus";
import { ContentActionDialog } from "./ContentActionDialog";

export function AdminDatasetsPage({ datasetId }: { datasetId?: string }) {
  const t = useTranslations("adminContent");
  const tCommon = useTranslations("adminAccess");
  const locale = useLocale();
  const content = useAdminContent();
  const ai = useAdminAi();
  const operations = useAdminOperations();
  const workspace = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [state, setState] = useState<string>(FILTER_ALL);
  const [action, setAction] = useState<ContentCommand | null>(null);
  const [recover, setRecover] = useState(false);
  const dataset = content.model.datasets.find(
    (item) => can(CAPABILITIES.DATASETS_READ) && item.id === datasetId && workspace.inScope(item.scope),
  );
  const rows = content.model.datasets.filter(
    (item) => workspace.inScope(item.scope) && (state === FILTER_ALL || state === item.rights),
  );
  const projection = operations.model.projections.find(
    (item) => item.id === dataset?.projectionId && item.scope === dataset?.scope,
  );
  const questions = content.model.questions.filter(
    (item) => item.datasetId === datasetId && workspace.inScope(item.scope),
  );
  const runs = ai.model.runs.filter((item) => item.datasetId === datasetId && workspace.inScope(item.scope));
  const allowed = Boolean(dataset && content.canUseSource(dataset.id, dataset.currentVersion, dataset.scope));
  function rights(item: Dataset) {
    setAction({
      kind: CONTENT_ACTIONS.RIGHTS,
      datasetId: item.id,
      expectedRevision: item.revision,
      license: item.license,
      evidence: item.evidence,
      reason: "",
      confirmed: false,
    });
  }
  const columns: TableColumn<Dataset>[] = [
    {
      key: "title",
      header: t("dataset"),
      width: proportional(4),
      renderCell: (row) => (
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.dataset(row.id)}>
          {row.title}
        </Link>
      ),
    },
    { key: "owner", header: t("owner"), width: proportional(2) },
    {
      key: "rights",
      header: t("rights"),
      width: proportional(2),
      renderCell: (row) => <ContentStatus state={row.rights} />,
    },
    {
      key: "license",
      header: t("license"),
      width: proportional(2),
      renderCell: (row) => t(`licenses.${row.license}`),
    },
    {
      key: "projectionId",
      header: t("useReadiness"),
      width: proportional(3),
      renderCell: (row) =>
        t(
          content.canUseSource(row.id, row.currentVersion, row.scope)
            ? "sourceUsable"
            : datasetRightsApproved(row)
              ? "awaitingProcessing"
              : "blockedRights",
        ),
    },
  ];
  return (
    <>
      {datasetId ? (
        <AdminPreviewScreen
          title={dataset?.title ?? t("views.datasets")}
          description={t("datasetDescription")}
          capability={CAPABILITIES.DATASETS_READ}
          missing={!dataset}
        >
          {dataset ? (
            <div className="flex flex-col gap-5">
              <ContentNavigation active={CONTENT_VIEWS.DATASETS} />
              <section className="rounded-card border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <ContentStatus state={dataset.rights} />
                  <p className="text-xs text-fg-muted">
                    {tCommon("form.scopeSummary", { scope: tCommon(`scopes.${dataset.scope}`) })}
                  </p>
                </div>
                <p className="my-4 rounded-control bg-info-subtle p-3 text-sm text-fg-brand">
                  {t(allowed ? "sourceReadyNote" : "sourceBlocked")}
                </p>
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  {[
                    [t("owner"), dataset.owner],
                    [t("source"), dataset.source],
                    [t("license"), t(`licenses.${dataset.license}`)],
                    [t("visibility"), t("organizationOnly")],
                    [t("language"), dataset.language],
                    [t("objective"), dataset.objective],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-fg-muted">{label}</dt>
                      <dd className="mt-1">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-fg-muted">{t("privateNote")}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {can(CAPABILITIES.DATASETS_WRITE) ? (
                    <>
                      <Button
                        variant="primary"
                        label={t("actions.approveRights")}
                        onClick={() => rights(dataset)}
                      />
                      {dataset.rights === RIGHTS_STATES.APPROVED ? (
                        <Button
                          variant="destructive"
                          label={t("actions.revokeRights")}
                          onClick={() =>
                            setAction({
                              kind: CONTENT_ACTIONS.REVOKE,
                              datasetId: dataset.id,
                              expectedRevision: dataset.revision,
                              reason: "",
                              confirmed: false,
                            })
                          }
                        />
                      ) : null}
                    </>
                  ) : null}
                </div>
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("rightsEvidence")}</h2>
                <p className="mt-3 text-sm text-fg-muted">{dataset.evidence || t("noEvidence")}</p>
                {dataset.rightsHistory.length ? (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-medium">{t("rightsHistory")}</summary>
                    <ol className="mt-3 divide-y divide-border">
                      {[...dataset.rightsHistory].reverse().map((entry) => (
                        <li key={entry.revision} className="flex flex-col gap-2 py-3 text-sm">
                          <ContentStatus state={entry.rights} />
                          <p>{t(`licenses.${entry.license}`)}</p>
                          <p>{entry.evidence}</p>
                          <p className="text-fg-muted">
                            {entry.reason} · {formatDateTime(entry.at, locale)}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : null}
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("dataVersions")}</h2>
                <ul className="mt-3 divide-y divide-border">
                  {dataset.versions.map((version) => (
                    <li key={version.version} className="py-3">
                      <p className="text-sm font-medium">
                        {version.document} ·{" "}
                        {t("documentVersion", { version: formatNumber(version.version, locale) })}
                      </p>
                      <p className="mt-1 text-xs text-fg-muted">{formatDateTime(version.at, locale)}</p>
                      <AdminTechnicalDetails>
                        <p className="break-all">{version.hash}</p>
                      </AdminTechnicalDetails>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("searchAvailability")}</h2>
                <p className="mt-3 text-sm text-fg-muted">
                  {projection
                    ? t(
                        projection.indexedRevision === projection.revision
                          ? "searchCurrent"
                          : "searchOutdated",
                      )
                    : t(datasetRightsApproved(dataset) ? "awaitingProcessing" : "sourceBlocked")}
                </p>
                <p className="mt-2 text-xs text-fg-muted">{t("indexNeverGrantsRights")}</p>
                {projection ? (
                  <AdminTechnicalDetails>
                    <p>
                      {t("indexedVersion", { version: formatNumber(projection.indexedRevision, locale) })}
                    </p>
                  </AdminTechnicalDetails>
                ) : null}
                {projection &&
                allowed &&
                can(CAPABILITIES.OPERATIONS_READ) &&
                can(CAPABILITIES.OPERATIONS_REBUILD) ? (
                  <div className="mt-4">
                    <Button variant="secondary" label={t("updateSearch")} onClick={() => setRecover(true)} />
                  </div>
                ) : null}
                <p className="mt-4 text-xs text-fg-muted">{t("uploadWorkflowNote")}</p>
                {can(CAPABILITIES.COURSE_CREATE) ? (
                  <Link
                    href={STUDIO_ROUTES.studioResources}
                    className="mt-2 inline-block text-sm font-medium text-fg-brand"
                  >
                    {t("documentWorkflow")}
                  </Link>
                ) : null}
                <AdminTechnicalDetails>
                  <p>{t("reindexScopeNote")}</p>
                  <p>{dataset.ingestionRun}</p>
                  <p>{dataset.projectionId ?? tCommon("workspace.unavailable")}</p>
                </AdminTechnicalDetails>
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("qualityChecks")}</h2>
                <p className="mt-3 text-sm text-fg-muted">
                  {dataset.quality.checked
                    ? t("qualitySample", {
                        accepted: formatNumber(dataset.quality.accepted, locale),
                        checked: formatNumber(dataset.quality.checked, locale),
                      })
                    : t("noQualityEvidence")}
                </p>
                <p className="mt-2 text-xs text-fg-muted">{t("estimatesNote")}</p>
              </section>
              <section className="rounded-card border border-border bg-surface p-5">
                <h2 className="text-base font-semibold">{t("originAndUsage")}</h2>
                <p className="mt-2 text-sm text-fg-muted">{t(allowed ? "lineageNote" : "lineageBlocked")}</p>
                <div className="mt-4 grid gap-5 md:grid-cols-2">
                  <div>
                    <h3 className="text-sm font-medium">{t("linkedQuestions")}</h3>
                    {questions.length ? (
                      <ul className="mt-2 flex flex-col gap-2">
                        {questions.map((item) => (
                          <li key={item.id}>
                            {can(CAPABILITIES.QUESTIONS_READ) ? (
                              <Link
                                href={ADMIN_PREVIEW_ROUTES.question(item.id)}
                                className="text-sm text-fg-brand"
                              >
                                {item.title}
                              </Link>
                            ) : (
                              <p className="text-sm text-fg-muted">{tCommon("workspace.restricted")}</p>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-fg-muted">{t("noLinkedQuestions")}</p>
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium">{t("linkedArtifacts")}</h3>
                    <ul className="mt-2 flex flex-col gap-2 text-sm text-fg-muted">
                      {dataset.artifacts.map((item) => (
                        <li key={item.id}>
                          {item.title} ·{" "}
                          {t("documentVersion", { version: formatNumber(item.version, locale) })}
                        </li>
                      ))}
                    </ul>
                    {!dataset.artifacts.length ? (
                      <p className="mt-2 text-xs text-fg-muted">{t("noLinkedArtifacts")}</p>
                    ) : null}
                  </div>
                  {can(CAPABILITIES.AI_READ) ? (
                    <div>
                      <h3 className="text-sm font-medium">{t("generationHistory")}</h3>
                      <ul className="mt-2 flex flex-col gap-2">
                        {runs.map((run) => (
                          <li key={run.id}>
                            <Link href={ADMIN_PREVIEW_ROUTES.aiRun(run.id)} className="text-sm text-fg-brand">
                              {run.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-medium">{t("sourceSections")}</summary>
                  {allowed ? (
                    <ul className="mt-3 flex flex-col gap-3">
                      {dataset.chunks.map((chunk) => (
                        <li key={chunk.id}>
                          <h3 className="text-sm font-medium">{chunk.label}</h3>
                          <p className="mt-1 text-sm text-fg-muted">{chunk.excerpt}</p>
                          <AdminTechnicalDetails>
                            <p>{chunk.id}</p>
                          </AdminTechnicalDetails>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-fg-muted">{t("sourceBlocked")}</p>
                  )}
                </details>
              </section>
            </div>
          ) : null}
        </AdminPreviewScreen>
      ) : (
        <AdminCollection
          title={t("views.datasets")}
          description={t("datasetDescription")}
          capability={CAPABILITIES.DATASETS_READ}
          rows={rows}
          columns={columns}
          renderMobileRow={(row) => (
            <div className="flex min-w-0 flex-col gap-3 text-sm">
              <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.dataset(row.id)}>
                {row.title}
              </Link>
              <ContentStatus state={row.rights} />
              <p className="text-fg-muted">{row.owner}</p>
              <p>
                {t(
                  content.canUseSource(row.id, row.currentVersion, row.scope)
                    ? "sourceUsable"
                    : datasetRightsApproved(row)
                      ? "awaitingProcessing"
                      : "blockedRights",
                )}
              </p>
            </div>
          )}
          searchText={(row) => `${row.title} ${row.owner} ${row.language} ${row.objective}`}
          filters={
            <Selector
              label={t("rights")}
              value={state}
              onChange={setState}
              options={[
                { value: FILTER_ALL, label: tCommon("workspace.all") },
                ...Object.values(RIGHTS_STATES).map((value) => ({ value, label: t(`states.${value}`) })),
              ]}
            />
          }
        >
          <ContentNavigation active={CONTENT_VIEWS.DATASETS} />
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t("privateNote")}</p>
        </AdminCollection>
      )}
      {action ? <ContentActionDialog initial={action} onClose={() => setAction(null)} /> : null}
      {recover && dataset?.projectionId ? (
        <RecoveryDialog
          action={{
            kind: RECOVERY_KINDS.REINDEX,
            target: dataset.projectionId,
            reason: "",
            confirmed: false,
          }}
          onClose={() => setRecover(false)}
        />
      ) : null}
    </>
  );
}
