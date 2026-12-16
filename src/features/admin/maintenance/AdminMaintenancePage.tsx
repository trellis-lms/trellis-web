"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { MAINTENANCE_LIMITS } from "@/entities/maintenance/maintenance.constants";
import { useMaintenance, useUpdateMaintenance } from "@/entities/maintenance/maintenance.queries";
import type { MaintenanceView } from "@/entities/maintenance/maintenance.types";
import { maintenanceErrorKey, type MaintenanceErrorKey } from "@/entities/maintenance/maintenance.utils";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { MaintenanceNotice } from "@/features/maintenance/shared/MaintenanceNotice";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
export function AdminMaintenancePage() {
  const query = useMaintenance();
  const t = useTranslations("adminAccess.maintenance");
  if (!query.data) return null;
  return (
    <AdminPreviewScreen
      title={t("title")}
      description={t("description")}
      capability={CAPABILITIES.SETTINGS_READ}
      className="py-4 lg:py-4"
    >
      <MaintenanceForm initial={query.data} />
    </AdminPreviewScreen>
  );
}
function MaintenanceForm({ initial }: { initial: MaintenanceView }) {
  const current = useMaintenance().data ?? initial;
  const t = useTranslations("adminAccess.maintenance");
  const { can } = useCan();
  const update = useUpdateMaintenance();
  const [enabled, setEnabled] = useState(initial.enabled),
    [title, setTitle] = useState(initial.title),
    [message, setMessage] = useState(initial.message),
    [version, setVersion] = useState(initial.version);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState<MaintenanceErrorKey | null>(null),
    [saved, setSaved] = useState(false);
  const writable = can(PERMISSIONS.MAINTENANCE_MANAGE);
  const dirty = enabled !== current.enabled || title !== current.title || message !== current.message;
  const invalid =
    title.length > MAINTENANCE_LIMITS.TITLE ||
    message.length > MAINTENANCE_LIMITS.MESSAGE ||
    (enabled && !message.trim());
  function apply() {
    if (!writable) return;
    update.mutate(
      { enabled, title: title.trim(), message: message.trim(), expectedVersion: version },
      {
        onSuccess: (result) => {
          setVersion(result.version);
          setTitle(result.title);
          setMessage(result.message);
          setError(null);
          setSaved(true);
        },
        onError: (cause) => {
          setError(maintenanceErrorKey(cause));
          setSaved(false);
        },
      },
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <section className="min-w-0 overflow-hidden rounded-card border border-border bg-surface">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="text-base font-semibold">{t("controls")}</h2>
          <p
            role="status"
            className="rounded-control bg-surface-sunken px-2 py-1 text-xs font-medium text-fg-brand"
          >
            {t(current.enabled ? "active" : "inactive")}
          </p>
        </header>
        <div className="grid gap-2 border-b border-border p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-5">
          <p className="text-sm font-medium">{t("access")}</p>
          <div className="min-w-0 space-y-2">
            <Switch
              size="sm"
              label={t("enable")}
              description={t("toggleHint")}
              value={enabled}
              onChange={(value) => {
                setEnabled(value);
                setSaved(false);
              }}
              isDisabled={!writable}
            />
            <p className="max-w-2xl text-xs leading-relaxed text-fg-muted">{t("impact")}</p>
          </div>
        </div>
        <div className="grid items-start gap-2 border-b border-border p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-5">
          <p className="text-sm font-medium">{t("noticeTitle")}</p>
          <TextInput
            size="sm"
            label={t("noticeTitle")}
            isLabelHidden
            value={title}
            onChange={(value) => {
              setTitle(value);
              setSaved(false);
            }}
            isDisabled={!writable}
          />
        </div>
        <div className="grid items-start gap-2 p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-5">
          <p className="text-sm font-medium">{t("message")}</p>
          <div className="min-w-0 space-y-2">
            <TextArea
              size="sm"
              rows={3}
              label={t("message")}
              isLabelHidden
              value={message}
              onChange={(value) => {
                setMessage(value);
                setSaved(false);
              }}
              isDisabled={!writable}
            />
            <p className="text-xs text-fg-muted">
              {t("limits", { title: MAINTENANCE_LIMITS.TITLE, message: MAINTENANCE_LIMITS.MESSAGE })}
            </p>
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-canvas px-4 py-3">
          <div className="min-w-0 flex-1 text-xs">
            {!writable ? <p className="text-fg-muted">{t("readOnly")}</p> : null}
            {error ? (
              <p role="alert" className="text-danger">
                {t(`errors.${error}`)}
              </p>
            ) : null}
            {saved ? (
              <p role="status" className="text-success">
                {t("saved")}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" label={t("preview")} onClick={() => setPreviewOpen(true)} />
            <Button
              size="sm"
              label={t("save")}
              isLoading={update.isPending}
              isDisabled={!writable || !dirty || invalid || version !== current.version}
              onClick={apply}
            />
          </div>
        </footer>
      </section>
      {version !== current.version ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface p-3"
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
              setError(null);
            }}
          />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-fg-muted">
        <Button size="sm" variant="ghost" label={t("openSite")} href={SITE_ROUTES.home} />
      </div>
      <Dialog isOpen={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogHeader title={t("preview")} onOpenChange={setPreviewOpen} />
        <div className="p-5">
          <MaintenanceNotice config={{ enabled, title, message }} />
        </div>
      </Dialog>
    </div>
  );
}
