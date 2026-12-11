"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { CircleCheck, Clock3, CircleAlert } from "@/ui/icons/lucide";
import { SYNC_STATES, OPERATIONS_VIEWS } from "@/entities/adminOperations/adminOperations.constants";
import { activeRecovery } from "@/entities/adminOperations/adminOperations.preview";
import type { Projection, RecoveryRequest } from "@/entities/adminOperations/adminOperations.types";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { Link } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { WorkspaceScopeFilter } from "../shared/AdminCollection";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { OperationsNavigation } from "./OperationsNavigation";
import { RecoveryDialog } from "./RecoveryDialog";

export function AdminProjectionsPage() {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const operations = useAdminOperations();
  const workspace = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [query, setQuery] = useState("");
  const [action, setAction] = useState<RecoveryRequest | null>(null);
  const permitted = operations.model.projections.filter((item) => workspace.inScope(item.scope));
  const rows = permitted.filter((row) =>
    t(`operations.features.${row.feature}`).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const activeJob = (row: Projection) =>
    operations.model.jobs.find((job) => job.target === row.id && activeRecovery(job));
  const syncState = (row: Projection) =>
    activeJob(row)
      ? SYNC_STATES.PROCESSING
      : row.indexedRevision < row.revision
        ? SYNC_STATES.OUTDATED
        : SYNC_STATES.SYNCED;

  return (
    <>
      <AdminPreviewScreen
        title={t("operations.views.projections")}
        description={t("operations.projectionDescription")}
        capability={CAPABILITIES.OPERATIONS_READ}
      >
        <div className="flex flex-col gap-6">
          <OperationsNavigation active={OPERATIONS_VIEWS.PROJECTIONS} />
          <dl className="grid grid-cols-3 gap-3">
            {Object.values(SYNC_STATES).map((key) => (
              <div key={key} className="rounded-card border border-border bg-surface p-4">
                <dt className="text-xs text-fg-muted sm:text-sm">{t(`operations.syncStates.${key}`)}</dt>
                <dd className="mt-2 text-2xl font-semibold">
                  {formatNumber(permitted.filter((row) => syncState(row) === key).length, locale)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label={t("workspace.search")} value={query} onChange={setQuery} />
            <WorkspaceScopeFilter />
          </div>
          {rows.length ? (
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {rows.map((row) => {
                const active = activeJob(row);
                const state = syncState(row);
                const current = state === SYNC_STATES.SYNCED;
                return (
                  <li key={row.id} className="flex flex-col gap-4 p-5 lg:p-6">
                    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto]">
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="text-base font-semibold">
                            {t(`operations.features.${row.feature}`)}
                          </h2>
                          <span
                            className={
                              current
                                ? "inline-flex items-center gap-2 text-xs text-success"
                                : "inline-flex items-center gap-2 text-xs text-fg-brand"
                            }
                          >
                            <Icon icon={current ? CircleCheck : active ? Clock3 : CircleAlert} size="xsm" />
                            {t(`operations.syncStates.${state}`)}
                          </span>
                        </div>
                        <p className="max-w-prose text-sm leading-relaxed text-fg-muted">
                          {t(current ? "operations.syncedHint" : `operations.impacts.${row.feature}`)}
                        </p>
                        <p className="text-xs text-fg-subtle">
                          {t("form.scopeSummary", { scope: t(`scopes.${row.scope}`) })}
                        </p>
                        <p className="text-xs text-fg-muted">
                          {t("product.lastSuccessfulUpdate")}: {formatDateTime(row.updatedAt, locale)}
                        </p>
                      </div>
                      <div className="flex items-center xl:justify-end">
                        {active ? (
                          <Link
                            href={ADMIN_PREVIEW_ROUTES.job(active.id)}
                            className="text-sm font-medium text-fg-brand"
                          >
                            {t("operations.followProgress")}
                          </Link>
                        ) : current ? (
                          <span className="text-sm text-fg-muted">{t("operations.noAction")}</span>
                        ) : can(CAPABILITIES.OPERATIONS_REBUILD) ? (
                          <Button
                            variant="secondary"
                            label={t(`operations.featureActions.${row.feature}`)}
                            onClick={() =>
                              setAction({
                                kind: row.supportedAction,
                                target: row.id,
                                reason: "",
                                confirmed: false,
                              })
                            }
                          />
                        ) : (
                          <p className="max-w-prose text-xs leading-relaxed text-fg-muted">
                            {t("product.contactOperator")}
                          </p>
                        )}
                      </div>
                    </div>
                    <AdminTechnicalDetails>
                      <p>{row.id}</p>
                      <p>
                        {t("operations.sourceRevision")}: {formatNumber(row.revision, locale)}
                      </p>
                      <p>
                        {t("operations.indexedRevision")}: {formatNumber(row.indexedRevision, locale)}
                      </p>
                    </AdminTechnicalDetails>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title={t("states.empty")} description={t("users.clearHint")} />
          )}
          <p className="text-xs leading-relaxed text-fg-muted">{t("operations.projectionNote")}</p>
        </div>
      </AdminPreviewScreen>
      {action ? <RecoveryDialog action={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
