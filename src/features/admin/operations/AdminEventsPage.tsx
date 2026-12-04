"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@/i18n/navigation";
import {
  EVENT_STATES,
  OPERATIONS_VIEWS,
  RECOVERY_KINDS,
} from "@/entities/adminOperations/adminOperations.constants";
import type { OperationEvent, RecoveryRequest } from "@/entities/adminOperations/adminOperations.types";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { OperationsNavigation } from "./OperationsNavigation";
import { OperationStatus } from "./OperationStatus";
import { RecoveryDialog } from "./RecoveryDialog";

export function AdminEventsPage({
  deadLetters = false,
  eventId,
}: {
  deadLetters?: boolean;
  eventId?: string;
}) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const operations = useAdminOperations();
  const workspace = useAdminWorkspace();
  const preview = useAdminPreview();
  const [state, setState] = useState<string>(FILTER_ALL);
  const [action, setAction] = useState<RecoveryRequest | null>(null);
  const event = operations.model.events.find((item) => item.id === eventId && workspace.inScope(item.scope));
  const view = deadLetters ? OPERATIONS_VIEWS.DLQ : OPERATIONS_VIEWS.EVENTS;
  const rows = operations.model.events.filter(
    (item) =>
      workspace.inScope(item.scope) &&
      (!deadLetters || item.state === EVENT_STATES.DEAD || item.state === EVENT_STATES.RECOVERING) &&
      (state === FILTER_ALL || state === item.state),
  );
  const replay = (item: OperationEvent) =>
    setAction({ kind: RECOVERY_KINDS.REPLAY, target: item.id, reason: "", confirmed: false });
  const columns: TableColumn<OperationEvent>[] = [
    {
      key: "feature",
      header: t("product.feature"),
      width: proportional(2),
      renderCell: (row) => (
        <Link href={ADMIN_PREVIEW_ROUTES.event(row.id)} className="font-medium text-fg-brand">
          {t(`operations.features.${row.feature}`)}
        </Link>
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
          row.state === EVENT_STATES.DELIVERED
            ? "operations.syncedHint"
            : `operations.impacts.${row.feature}`,
        ),
    },
    {
      key: "at",
      header: t("product.lastUpdate"),
      width: proportional(2),
      renderCell: (row) => formatDateTime(row.at, locale),
    },
    {
      key: "actions",
      header: t("product.nextAction"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.event(row.id)}>
          {t(row.state === EVENT_STATES.DEAD ? "operations.reviewIssue" : "operations.viewProgress")}
        </Link>
      ),
    },
  ];
  return (
    <>
      {eventId ? (
        <AdminPreviewScreen
          title={event ? t(`operations.features.${event.feature}`) : t("operations.event")}
          capability={CAPABILITIES.OPERATIONS_READ}
          missing={!event}
          description={t("operations.eventDescription")}
        >
          {event ? (
            <div className="flex flex-col gap-6">
              <OperationsNavigation active={view} />
              <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
                <OperationStatus state={event.state} />
                <h2 className="text-base font-semibold">{t("product.impact")}</h2>
                <p className="text-sm text-fg-muted">
                  {t(
                    event.state === EVENT_STATES.DELIVERED
                      ? "operations.syncedHint"
                      : `operations.impacts.${event.feature}`,
                  )}
                </p>
                <p className="text-sm">{t("form.scopeSummary", { scope: t(`scopes.${event.scope}`) })}</p>
                <p className="text-sm text-fg-muted">{t(`operations.recommendations.${event.state}`)}</p>
                {preview.can(CAPABILITIES.OPERATIONS_REPLAY) && event.state === EVENT_STATES.DEAD ? (
                  <div>
                    <Button
                      variant="primary"
                      label={t("operations.kinds.replay")}
                      onClick={() => replay(event)}
                    />
                  </div>
                ) : event.state === EVENT_STATES.DEAD ? (
                  <p className="text-sm text-fg-muted">{t("product.contactOperator")}</p>
                ) : null}
              </section>
              <AdminTechnicalDetails>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {[
                    [t("operations.event"), event.id],
                    [t("operations.type"), event.type],
                    [t("workspace.correlation"), event.correlationId],
                    [t("operations.consumer"), event.consumer],
                    [t("operations.deliveryAttempts"), formatNumber(event.attempts, locale)],
                    [t("operations.failure"), event.error ?? t("operations.noFailure")],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-fg-muted">{label}</dt>
                      <dd className="mt-2 break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-sm text-fg-muted">{t("operations.redaction")}</p>
                <dl className="divide-y divide-border text-sm">
                  {Object.entries(event.payload).map(([key, value]) => (
                    <div key={key} className="flex flex-wrap justify-between gap-3 py-3">
                      <dt className="font-mono text-fg-muted">{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </AdminTechnicalDetails>
              <section>
                <h2 className="text-base font-semibold">{t("operations.history")}</h2>
                <ul className="mt-3 divide-y divide-border">
                  {operations.model.jobs
                    .filter((job) => job.target === event.id)
                    .map((job) => (
                      <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.job(job.id)}>
                          {t(`operations.kinds.${job.kind}`)} · {formatDateTime(job.createdAt, locale)}
                        </Link>
                        <OperationStatus state={job.state} />
                      </li>
                    ))}
                </ul>
                <Link className="mt-3 inline-flex text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.jobs}>
                  {t("operations.openJobs")}
                </Link>
              </section>
            </div>
          ) : null}
        </AdminPreviewScreen>
      ) : (
        <AdminCollection
          title={t(`operations.views.${view}`)}
          description={t("operations.eventDescription")}
          capability={CAPABILITIES.OPERATIONS_READ}
          rows={rows}
          columns={columns}
          searchText={(row) =>
            `${t(`operations.features.${row.feature}`)} ${preview.can(CAPABILITIES.DIAGNOSTICS_READ) ? `${row.id} ${row.type} ${row.correlationId} ${row.consumer}` : ""}`
          }
          filters={
            <Selector
              label={t("fields.state")}
              value={state}
              onChange={setState}
              options={[
                { value: FILTER_ALL, label: t("workspace.all") },
                ...Object.values(EVENT_STATES).map((value) => ({
                  value,
                  label: t(`operations.states.${value}`),
                })),
              ]}
            />
          }
        >
          <OperationsNavigation active={view} />
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
            {t("operations.safeNote")}
          </p>
        </AdminCollection>
      )}
      {action ? <RecoveryDialog action={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
