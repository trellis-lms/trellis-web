"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { auditKeys } from "@/entities/audit/audit.queries";
import { MAINTENANCE_LIMITS } from "@/entities/maintenance/maintenance.constants";
import { useMaintenance, useUpdateMaintenance } from "@/entities/maintenance/maintenance.queries";
import type { MaintenanceView } from "@/entities/maintenance/maintenance.types";
import { maintenanceErrorKey } from "@/entities/maintenance/maintenance.utils";
import { AuditHistorySection } from "@/features/admin/audit/AuditHistorySection";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { SettingsRow } from "@/ui/layout/SettingsRow";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";
import { Badge } from "@astryxdesign/core/Badge";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { MaintenanceNotice } from "@/features/maintenance/shared/MaintenanceNotice";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
export function AdminMaintenancePage() {
  const query = useMaintenance();
  if (!query.data) return null;
  return (
    <RequirePermission permission={[PERMISSIONS.MAINTENANCE_MANAGE, PERMISSIONS.SETTINGS_READ]}>
      <MaintenanceForm initial={query.data} />
    </RequirePermission>
  );
}
function MaintenanceForm({ initial }: { initial: MaintenanceView }) {
  const current = useMaintenance().data ?? initial;
  const t = useTranslations("adminAccess.maintenance");
  const { can } = useCan();
  const update = useUpdateMaintenance();
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(initial.enabled),
    [title, setTitle] = useState(initial.title),
    [message, setMessage] = useState(initial.message),
    [version, setVersion] = useState(initial.version);
  const [previewOpen, setPreviewOpen] = useState(false);
  const writable = can(PERMISSIONS.MAINTENANCE_MANAGE);
  const dirty = enabled !== current.enabled || title !== current.title || message !== current.message;
  const invalid =
    title.length > MAINTENANCE_LIMITS.TITLE ||
    message.length > MAINTENANCE_LIMITS.MESSAGE ||
    (enabled && !message.trim());
  const feedback = useMutationFeedback<MaintenanceView>({
    success: t("saved"),
    errorMessage: (cause) => t(`errors.${maintenanceErrorKey(cause)}`),
  });
  function apply() {
    if (!writable) return;
    update.mutate(
      { enabled, title: title.trim(), message: message.trim(), expectedVersion: version },
      {
        onSuccess: (result) => {
          setVersion(result.version);
          setTitle(result.title);
          setMessage(result.message);
          feedback.onSuccess(result);
          void queryClient.invalidateQueries({ queryKey: auditKeys.all });
        },
        onError: feedback.onError,
      },
    );
  }
  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader
        title={t("title")}
        description={t("description")}
        aside={
          <Badge
            variant={current.enabled ? "warning" : "success"}
            label={t(current.enabled ? "active" : "inactive")}
          />
        }
      />
      <SettingsRow label={t("enable")} description={`${t("toggleHint")} ${t("impact")}`}>
        <Switch
          label={t("enable")}
          isLabelHidden
          value={enabled}
          onChange={(value) => {
            setEnabled(value);
          }}
          isDisabled={!writable}
        />
      </SettingsRow>
      <SettingsRow label={t("noticeTitle")} isStacked>
        <TextInput
          label={t("noticeTitle")}
          isLabelHidden
          width="100%"
          value={title}
          onChange={(value) => {
            setTitle(value);
          }}
          isDisabled={!writable}
        />
      </SettingsRow>
      <SettingsRow
        label={t("message")}
        description={t("limits", { title: MAINTENANCE_LIMITS.TITLE, message: MAINTENANCE_LIMITS.MESSAGE })}
        isStacked
      >
        <TextArea
          rows={4}
          label={t("message")}
          isLabelHidden
          width="100%"
          value={message}
          onChange={(value) => {
            setMessage(value);
          }}
          isDisabled={!writable}
        />
      </SettingsRow>
      <SettingsSaveBar note={!writable ? t("readOnly") : dirty ? t("unsaved") : undefined}>
        <Button variant="secondary" label={t("preview")} onClick={() => setPreviewOpen(true)} />
        <Button
          variant="primary"
          label={t("save")}
          isLoading={update.isPending}
          isDisabled={!writable || !dirty || invalid || version !== current.version}
          onClick={apply}
        />
      </SettingsSaveBar>
      {version !== current.version ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface p-3"
        >
          <p className="text-sm text-danger">{t("errors.conflict")}</p>
          <Button
            size="sm"
            variant="secondary"
            label={t("loadCurrent")}
            onClick={() => {
              setEnabled(current.enabled);
              setTitle(current.title);
              setMessage(current.message);
              setVersion(current.version);
            }}
          />
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-fg-muted">
        <Button size="sm" variant="ghost" label={t("openSite")} href={SITE_ROUTES.home} />
      </div>
      {can(PERMISSIONS.AUDIT_READ) ? <AuditHistorySection /> : null}
      <Dialog isOpen={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogHeader title={t("preview")} onOpenChange={setPreviewOpen} />
        <div className="p-5">
          <MaintenanceNotice config={{ enabled, title, message }} />
        </div>
      </Dialog>
    </div>
  );
}
