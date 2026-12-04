"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { type MAINTENANCE_ERRORS, MAINTENANCE_LIMITS } from "@/entities/maintenance/maintenance.constants";
import {
  isMaintenanceAdmin,
  useMaintenancePreview,
  saveMaintenancePreview,
} from "@/entities/maintenance/maintenance.preview";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useAdminPreview } from "../shared/AdminPreviewProvider";
import { AdminPreviewScreen } from "../shared/AdminPreviewScreen";
import { MaintenanceNotice } from "@/features/maintenance/shared/MaintenanceNotice";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { formatDateTime } from "@/shared/lib/format";
export function AdminMaintenancePage() {
  const current = useMaintenancePreview();
  const t = useTranslations("adminAccess.maintenance");
  if (!current) return null;
  return (
    <AdminPreviewScreen
      title={t("title")}
      description={t("description")}
      capability={CAPABILITIES.SETTINGS_READ}
      className="py-4 lg:py-4"
    >
      <MaintenanceForm initial={current} />
    </AdminPreviewScreen>
  );
}
function MaintenanceForm({ initial }: { initial: NonNullable<ReturnType<typeof useMaintenancePreview>> }) {
  const current = useMaintenancePreview() ?? initial;
  const t = useTranslations("adminAccess.maintenance");
  const locale = useLocale();
  const user = useAuthenticatedUser();
  const { can } = useAdminPreview();
  const [enabled, setEnabled] = useState(initial.enabled),
    [title, setTitle] = useState(initial.title),
    [message, setMessage] = useState(initial.message),
    [revision, setRevision] = useState(initial.revision);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirm, setConfirm] = useState(false),
    [error, setError] = useState<(typeof MAINTENANCE_ERRORS)[keyof typeof MAINTENANCE_ERRORS] | null>(null),
    [saved, setSaved] = useState(false);
  const writable = can(CAPABILITIES.SETTINGS_WRITE) && isMaintenanceAdmin(user);
  const dirty = enabled !== current.enabled || title !== current.title || message !== current.message;
  const invalid =
    title.length > MAINTENANCE_LIMITS.TITLE ||
    message.length > MAINTENANCE_LIMITS.MESSAGE ||
    (enabled && !message.trim());
  function apply() {
    if (!writable) return;
    const result = saveMaintenancePreview({ enabled, title, message }, revision, user);
    setConfirm(false);
    if (!result.ok) {
      setError(result.error);
      setSaved(false);
      return;
    }
    setRevision(revision + 1);
    setTitle(title.trim());
    setMessage(message.trim());
    setError(null);
    setSaved(true);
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
            {t(current.unavailable ? "unavailable" : current.enabled ? "active" : "inactive")}
          </p>
        </header>
        <div className="grid gap-2 border-b border-border p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-5">
          <p className="text-sm font-medium">{t("access")}</p>
          <div className="min-w-0 space-y-2">
            <CheckboxInput
              size="sm"
              label={t("enable")}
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
              isDisabled={!writable || !dirty || invalid || revision !== current.revision}
              onClick={() => setConfirm(true)}
            />
          </div>
        </footer>
      </section>
      {revision !== current.revision ? (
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
              setRevision(current.revision);
              setError(null);
            }}
          />
        </div>
      ) : null}
      <details className="rounded-control border border-border bg-surface px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{t("history")}</summary>
        {current.history.length ? (
          <ul className="mt-2 max-h-60 divide-y divide-border overflow-y-auto">
            {current.history.map((event) => (
              <li key={event.revision} className="flex flex-wrap justify-between gap-1 py-2 text-xs">
                <span>{t(`actions.${event.action}`)}</span>
                <time dateTime={event.at} className="text-fg-muted">
                  {formatDateTime(event.at, locale)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-fg-muted">{t("noHistory")}</p>
        )}
      </details>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-fg-muted">
        <details className="min-w-0 flex-1">
          <summary className="cursor-pointer">{t("scopeNote")}</summary>
          <p className="mt-2 max-w-3xl leading-relaxed">{t("mockNotice")}</p>
        </details>
        <Button size="sm" variant="ghost" label={t("openSite")} href={SITE_ROUTES.home} />
      </div>
      <Dialog isOpen={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogHeader title={t("preview")} onOpenChange={setPreviewOpen} />
        <div className="p-5">
          <MaintenanceNotice config={{ enabled, title, message }} />
        </div>
      </Dialog>
      <Dialog isOpen={confirm} purpose="form" onOpenChange={setConfirm}>
        <DialogHeader title={t("confirmTitle")} />
        <div className="space-y-4 p-5">
          <p className="text-sm">{t(enabled ? "confirmEnable" : "confirmDisable")}</p>
          <p className="text-sm break-words whitespace-pre-wrap text-fg-muted">
            {message || t("defaultMessage")}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={() => setConfirm(false)} />
            <Button
              label={t("confirm")}
              isDisabled={!writable || invalid || revision !== current.revision}
              onClick={apply}
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
