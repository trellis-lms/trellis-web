"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { CAPABILITIES, ROW_ID_KEY, SCOPE_IDS } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  BOOLEAN_VALUES,
  SETTING_KINDS,
  WORKSPACE_ACTIONS,
} from "@/entities/adminWorkspace/adminWorkspace.constants";
import type { PlatformSetting, WorkspaceCommand } from "@/entities/adminWorkspace/adminWorkspace.types";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { AuthMethodsCard } from "./AuthMethodsCard";
import { WorkspaceActionDialog } from "../shared/WorkspaceActionDialog";

const HISTORY_WIDTH = "40rem";

export function AdminSettingsPage({ flags = false }: { flags?: boolean }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model } = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [action, setAction] = useState<WorkspaceCommand | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const history = model.settings.find((row) => row.id === historyId);
  const valueLabel = (setting: PlatformSetting, value: string) =>
    setting.kind === SETTING_KINDS.BOOLEAN
      ? t(value === BOOLEAN_VALUES.ON ? "workspace.enabled" : "workspace.disabled")
      : value;
  const columns: TableColumn<PlatformSetting>[] = [
    {
      key: "id",
      header: t("workspace.setting"),
      width: proportional(2),
      renderCell: (row) => (
        <div className="flex flex-col gap-2">
          <strong className="text-sm font-medium">{t(`settingLabels.${row.id}`)}</strong>
          <p className="text-xs text-fg-muted">{t(`settingDescriptions.${row.id}`)}</p>
        </div>
      ),
    },
    {
      key: "value",
      header: t("workspace.currentValue"),
      width: proportional(1),
      renderCell: (row) => valueLabel(row, row.value),
    },
    {
      key: "defaultValue",
      header: t("workspace.safeDefault"),
      width: proportional(1),
      renderCell: (row) => valueLabel(row, row.defaultValue),
    },
    {
      key: "revision",
      header: t("workspace.version"),
      width: proportional(1),
      renderCell: (row) => formatNumber(row.revision, locale),
    },
    {
      key: "history",
      header: t("fields.actions"),
      width: proportional(2),
      renderCell: (row) => (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            label={t("workspace.history")}
            onClick={() => setHistoryId(row.id)}
          />
          {can(CAPABILITIES.SETTINGS_WRITE) ? (
            <>
              <Button
                size="sm"
                label={t("workspace.edit")}
                onClick={() =>
                  setAction({
                    kind: WORKSPACE_ACTIONS.SAVE_SETTING,
                    target: row.id,
                    scope: SCOPE_IDS.GLOBAL,
                    reason: "",
                    expectedRevision: row.revision,
                    value: row.value,
                  })
                }
              />
              {row.history.length > 1 ? (
                <Button
                  size="sm"
                  label={t("workspaceActions.rollbackSetting")}
                  onClick={() =>
                    setAction({
                      kind: WORKSPACE_ACTIONS.ROLLBACK_SETTING,
                      target: row.id,
                      scope: SCOPE_IDS.GLOBAL,
                      reason: "",
                      expectedRevision: row.revision,
                    })
                  }
                />
              ) : null}
            </>
          ) : null}
        </div>
      ),
    },
  ];
  return (
    <>
      <AdminPreviewScreen
        title={t(flags ? "workspace.flagsTitle" : "workspace.settingsTitle")}
        description={t("workspace.settingsDescription")}
        capability={CAPABILITIES.SETTINGS_READ}
      >
        <div className="flex flex-col gap-5">
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
            {t("workspace.settingsNote")}
          </p>
          {flags ? null : <AuthMethodsCard />}
          <div className="rounded-control border border-border bg-surface">
            <Table
              data={model.settings.filter((row) => row.isFlag === flags)}
              columns={columns}
              idKey={ROW_ID_KEY}
            />
          </div>
        </div>
      </AdminPreviewScreen>
      {history ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) {
              setHistoryId(null);
            }
          }}
          purpose="info"
          width={HISTORY_WIDTH}
        >
          <DialogHeader
            title={t("workspace.history")}
            subtitle={t(`settingLabels.${history.id}`)}
            onOpenChange={() => setHistoryId(null)}
          />
          <ol className="flex flex-col divide-y divide-border p-4">
            {[...history.history].reverse().map((entry) => (
              <li key={entry.version} className="flex flex-col gap-2 py-3">
                <strong className="text-sm">
                  {t("workspace.versionValue", {
                    version: entry.version,
                    value: valueLabel(history, entry.value),
                  })}
                </strong>
                <p className="text-sm text-fg-muted">{entry.reason}</p>
                <time className="text-xs text-fg-muted" dateTime={entry.at}>
                  {formatDateTime(entry.at, locale)}
                </time>
              </li>
            ))}
          </ol>
        </Dialog>
      ) : null}
      {action ? <WorkspaceActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
