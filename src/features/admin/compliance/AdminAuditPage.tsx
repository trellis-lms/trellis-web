"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { CAPABILITIES, FILTER_ALL, PREVIEW_NOW } from "@/entities/identityAdmin/identityAdmin.constants";
import { TIME_WINDOWS } from "@/entities/adminWorkspace/adminWorkspace.constants";
import { RECOVERY_AUDIT_ACTIONS } from "@/entities/adminOperations/adminOperations.constants";
import type { ScopeId } from "@/entities/identityAdmin/identityAdmin.types";
import { formatDateTime } from "@/shared/lib/format";
import { AdminCollection } from "../shared/AdminCollection";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { AI_ACTIONS } from "@/entities/adminAi/adminAi.constants";

type AuditRow = {
  id: string;
  actor: string;
  action: string;
  target: string;
  targetId: string;
  scope: ScopeId;
  at: string;
  reason: string;
  correlationId: string;
  outcome: typeof AUDIT_SUCCESS | typeof AUDIT_DENIED | typeof AUDIT_FAILED;
};
const AUDIT_ACTOR = "Alex Morgan";
const AUDIT_SUCCESS = "success";
const AUDIT_DENIED = "denied";
const AUDIT_FAILED = "failed";
const DETAIL_WIDTH = "40rem";

export function AdminAuditPage() {
  const t = useTranslations("adminAccess");
  const tAi = useTranslations("adminAi");
  const tContent = useTranslations("adminContent");
  const locale = useLocale();
  const preview = useAdminPreview();
  const workspace = useAdminWorkspace();
  const operations = useAdminOperations();
  const ai = useAdminAi();
  const content = useAdminContent();
  const [detail, setDetail] = useState<AuditRow | null>(null);
  const [outcome, setOutcome] = useState<string>(FILTER_ALL);
  const [window, setWindow] = useState<string>(TIME_WINDOWS.ALL);
  const [action, setAction] = useState<string>(FILTER_ALL);
  function targetLabel(id: string): string {
    const contentTarget =
      content.model.questions.find((item) => item.id === id)?.title ??
      content.model.datasets.find((item) => item.id === id)?.title;
    if (contentTarget) {
      return contentTarget;
    }
    const aiTarget =
      ai.model.runs.find((item) => item.id === id)?.title ??
      ai.model.providers.find((item) => item.id === id)?.name ??
      ai.model.budgets.find((item) => item.id === id)?.name;
    if (aiTarget) {
      return aiTarget;
    }
    const user = preview.model.users.find((item) => item.id === id);
    const setting = workspace.model.settings.find((item) => item.id === id);
    const announcement = workspace.model.announcements.find((item) => item.id === id);
    const enrollment = workspace.model.enrollments.find((item) => item.id === id);
    const course = workspace.model.courses.find((item) => item.id === enrollment?.courseId);
    const job = operations.model.jobs.find((item) => item.id === id);
    return (
      user?.name ??
      (setting
        ? t(`settingLabels.${setting.id}`)
        : (announcement?.title ??
          course?.title ??
          (job ? t(`operations.features.${job.feature}`) : t("workspace.restricted"))))
    );
  }
  const rows: AuditRow[] = [
    ...content.model.audit.map<AuditRow>((entry) => ({
      id: entry.id,
      actor: AUDIT_ACTOR,
      action: tContent(`actions.${entry.action}`),
      target: targetLabel(entry.target),
      targetId: entry.target,
      scope: entry.scope,
      at: entry.at,
      reason: entry.reason,
      correlationId: entry.correlationId,
      outcome: AUDIT_SUCCESS,
    })),
    ...ai.model.audit.map<AuditRow>((entry) => ({
      id: entry.id,
      actor: AUDIT_ACTOR,
      action: tAi(`actions.${entry.action}`),
      target: targetLabel(entry.target),
      targetId: entry.target,
      scope: entry.scope,
      at: entry.at,
      reason: entry.reason,
      correlationId: entry.correlationId,
      outcome: entry.action === AI_ACTIONS.FAIL ? AUDIT_FAILED : AUDIT_SUCCESS,
    })),
    ...operations.model.audit.map<AuditRow>((entry) => ({
      id: entry.id,
      actor: AUDIT_ACTOR,
      action: t(`operations.auditActions.${entry.action}`),
      target: targetLabel(entry.target),
      targetId: entry.target,
      scope: entry.scope,
      at: entry.at,
      reason: entry.reason,
      correlationId: entry.correlationId,
      outcome: entry.action === RECOVERY_AUDIT_ACTIONS.FAIL ? AUDIT_FAILED : AUDIT_SUCCESS,
    })),
    ...preview.model.audit.map<AuditRow>((entry) => ({
      id: entry.id,
      actor: AUDIT_ACTOR,
      action: t(`actions.${entry.kind}`),
      target: targetLabel(entry.userId),
      targetId: entry.userId,
      scope: entry.scope,
      at: entry.at,
      reason: entry.reason,
      correlationId: entry.id,
      outcome: AUDIT_SUCCESS,
    })),
    ...workspace.model.audit.map<AuditRow>((entry) => ({
      id: entry.id,
      actor: AUDIT_ACTOR,
      action: t(`workspaceActions.${entry.action}`),
      target: targetLabel(entry.target),
      targetId: entry.target,
      scope: entry.scope,
      at: entry.at,
      reason: entry.reason,
      correlationId: entry.correlationId,
      outcome: AUDIT_SUCCESS,
    })),
  ];
  const permitted = rows.filter((row) => workspace.inScope(row.scope));
  const matching = permitted
    .filter(
      (row) =>
        (outcome === FILTER_ALL || outcome === row.outcome) &&
        (action === FILTER_ALL || action === row.action) &&
        (window === TIME_WINDOWS.ALL || row.at.slice(0, 10) === PREVIEW_NOW.slice(0, 10)),
    )
    .sort((left, right) => right.at.localeCompare(left.at) || right.id.localeCompare(left.id));
  const columns: TableColumn<AuditRow>[] = [
    {
      key: "at",
      header: t("workspace.time"),
      width: proportional(2),
      renderCell: (row) => formatDateTime(row.at, locale),
    },
    { key: "actor", header: t("workspace.actor"), width: proportional(1) },
    { key: "action", header: t("workspace.action"), width: proportional(2) },
    { key: "target", header: t("workspace.resource"), width: proportional(2) },
    {
      key: "outcome",
      header: t("workspace.outcome"),
      width: proportional(1),
      renderCell: (row) => t(`auditOutcomes.${row.outcome}`),
    },
    {
      key: "id",
      header: t("fields.actions"),
      width: proportional(1),
      renderCell: (row) => (
        <Button variant="ghost" size="sm" label={t("workspace.inspect")} onClick={() => setDetail(row)} />
      ),
    },
  ];
  return (
    <>
      <AdminCollection
        title={t("workspace.auditTitle")}
        description={t("workspace.auditDescription")}
        capability={CAPABILITIES.AUDIT_READ}
        rows={matching}
        columns={columns}
        searchText={(row) =>
          `${row.actor} ${row.action} ${row.target} ${preview.can(CAPABILITIES.DIAGNOSTICS_READ) ? row.correlationId : ""} ${row.reason}`
        }
        filters={
          <div className="grid gap-3 md:grid-cols-3">
            <Selector
              label={t("workspace.outcome")}
              value={outcome}
              options={[
                { value: FILTER_ALL, label: t("workspace.all") },
                { value: AUDIT_SUCCESS, label: t("auditOutcomes.success") },
                { value: AUDIT_DENIED, label: t("auditOutcomes.denied") },
                { value: AUDIT_FAILED, label: t("auditOutcomes.failed") },
              ]}
              onChange={setOutcome}
            />
            <Selector
              label={t("workspace.action")}
              value={action}
              options={[
                { value: FILTER_ALL, label: t("workspace.all") },
                ...[...new Set(permitted.map((row) => row.action))].map((value) => ({ value, label: value })),
              ]}
              onChange={setAction}
            />
            <Selector
              label={t("workspace.timeWindow")}
              value={window}
              options={Object.values(TIME_WINDOWS).map((value) => ({
                value,
                label: t(`timeWindows.${value}`),
              }))}
              onChange={setWindow}
            />
          </div>
        }
      >
        <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t("workspace.auditNote")}</p>
      </AdminCollection>
      {detail ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) {
              setDetail(null);
            }
          }}
          purpose="info"
          width={DETAIL_WIDTH}
        >
          <DialogHeader title={detail.action} subtitle={detail.target} onOpenChange={() => setDetail(null)} />
          <dl className="grid gap-4 p-4 text-sm">
            {[
              [t("workspace.actor"), detail.actor],
              [t("workspace.resource"), detail.target],
              [t("fields.scope"), t(`scopes.${detail.scope}`)],
              [t("fields.reason"), detail.reason],
              [t("workspace.time"), formatDateTime(detail.at, locale)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-fg-muted">{label}</dt>
                <dd className="mt-1 break-all">{value}</dd>
              </div>
            ))}
            <AdminTechnicalDetails>
              <p>
                {detail.id} · {detail.targetId}
              </p>
              <p>
                {t("workspace.correlation")}: {detail.correlationId}
              </p>
              <p>{t("workspace.redacted")}</p>
            </AdminTechnicalDetails>
          </dl>
        </Dialog>
      ) : null}
    </>
  );
}
