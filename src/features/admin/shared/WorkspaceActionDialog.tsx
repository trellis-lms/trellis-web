"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Switch } from "@astryxdesign/core/Switch";
import { Selector } from "@astryxdesign/core/Selector";
import {
  BOOLEAN_VALUES,
  SETTING_KINDS,
  WORKSPACE_ACTIONS,
} from "@/entities/adminWorkspace/adminWorkspace.constants";
import type { WorkspaceCommand, WorkspaceError } from "@/entities/adminWorkspace/adminWorkspace.types";
import {
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_SEVERITIES,
} from "@/entities/notification/notification.constants";
import { PREVIEW_DELAY_MS } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_SCOPES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import { useAdminPreview } from "./providers/AdminPreviewProvider";
import { useAdminWorkspace } from "./providers/AdminWorkspaceProvider";

const DIALOG_WIDTH = "36rem";

export function WorkspaceActionDialog({
  initial,
  onClose,
}: {
  initial: WorkspaceCommand;
  onClose: () => void;
}) {
  const t = useTranslations("adminAccess");
  const workspace = useAdminWorkspace();
  const preview = useAdminPreview();
  const [command, setCommand] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<WorkspaceError | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);
  const setting = workspace.model.settings.find((item) => item.id === command.target);
  const announcement = workspace.model.announcements.find((item) => item.id === command.target);
  const editAnnouncement = command.kind === WORKSPACE_ACTIONS.SAVE_ANNOUNCEMENT;
  const saveSetting = command.kind === WORKSPACE_ACTIONS.SAVE_SETTING;
  const rollback = command.kind === WORKSPACE_ACTIONS.ROLLBACK_SETTING;
  const enrollment = workspace.model.enrollments.find((item) => item.id === command.target);
  const enrollmentLabel = enrollment
    ? t("workspace.enrollmentTarget", {
        user: preview.model.users.find((item) => item.id === enrollment.userId)?.name ?? enrollment.userId,
        course:
          workspace.model.courses.find((item) => item.id === enrollment.courseId)?.title ??
          enrollment.courseId,
      })
    : undefined;
  const targetLabel = setting
    ? t(`settingLabels.${setting.id}`)
    : (announcement?.title ?? enrollmentLabel ?? command.target);
  const proposed = rollback ? setting?.history.at(-2)?.value : command.value;
  const destructive =
    command.kind === WORKSPACE_ACTIONS.SUSPEND_ENROLLMENT ||
    command.kind === WORKSPACE_ACTIONS.ARCHIVE_ANNOUNCEMENT;

  function change(values: Partial<WorkspaceCommand>) {
    setCommand((current) => ({ ...current, ...values }));
    setError(null);
  }

  function close(open: boolean) {
    if (!open && !busy.current) {
      onClose();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || done) {
      return;
    }
    busy.current = true;
    setPending(true);
    await new Promise<void>((resolve) => setTimeout(resolve, PREVIEW_DELAY_MS));
    const result = workspace.execute(command);
    if (result.ok) {
      setDone(true);
    } else {
      setError(result.error);
    }
    busy.current = false;
    setPending(false);
  }

  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t(`workspaceActions.${command.kind}`)}
        subtitle={targetLabel}
        onOpenChange={close}
      />
      {done ? (
        <div className="flex flex-col gap-5 p-4">
          <p role="status" className="rounded-control bg-success-subtle p-4 text-sm text-success">
            {t("form.success")}
          </p>
          <Button variant="primary" label={t("actions.done")} onClick={onClose} />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-4">
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
            {t(
              setting
                ? "product.settingImpact"
                : enrollment
                  ? "workspace.lifecycleNote"
                  : "product.announcementImpact",
            )}
          </p>
          {saveSetting && setting ? (
            setting.kind === SETTING_KINDS.BOOLEAN ? (
              <Switch
                label={t("workspace.newValue")}
                value={command.value === BOOLEAN_VALUES.ON}
                onChange={(checked) => change({ value: checked ? BOOLEAN_VALUES.ON : BOOLEAN_VALUES.OFF })}
                isDisabled={pending}
              />
            ) : (
              <TextInput
                label={t("workspace.newValue")}
                inputMode="numeric"
                value={command.value ?? ""}
                onChange={(value) => change({ value })}
                isDisabled={pending}
                description={t("workspace.range", { min: setting.min, max: setting.max })}
              />
            )
          ) : null}
          {setting ? (
            <p className="rounded-control bg-info-subtle p-3 text-sm text-fg-brand">
              {t("workspace.diff", {
                before: setting.value,
                after: proposed ?? setting.value,
                version: setting.revision,
              })}
            </p>
          ) : null}
          {editAnnouncement ? (
            <>
              <TextInput
                label={t("workspace.title")}
                value={command.title ?? ""}
                onChange={(title) => change({ title })}
                isRequired
                isDisabled={pending}
              />
              <TextArea
                label={t("workspace.body")}
                value={command.body ?? ""}
                onChange={(body) => change({ body })}
                isRequired
                isDisabled={pending}
              />
              <Selector
                label={t("workspace.audience")}
                value={command.audience ?? NOTIFICATION_AUDIENCES.ALL}
                options={Object.values(NOTIFICATION_AUDIENCES).map((value) => ({
                  value,
                  label: t(`notificationAudiences.${value}`),
                }))}
                onChange={(value) => {
                  const audience = Object.values(NOTIFICATION_AUDIENCES).find((item) => item === value);
                  if (audience) {
                    change({ audience });
                  }
                }}
                isDisabled={pending}
              />
              <Selector
                label={t("workspace.severity")}
                value={command.severity ?? NOTIFICATION_SEVERITIES.INFO}
                options={Object.values(NOTIFICATION_SEVERITIES).map((value) => ({
                  value,
                  label: t(`notificationSeverities.${value}`),
                }))}
                onChange={(value) => {
                  const severity = Object.values(NOTIFICATION_SEVERITIES).find((item) => item === value);
                  if (severity) {
                    change({ severity });
                  }
                }}
                isDisabled={pending}
              />
              {!command.target ? (
                <Selector
                  label={t("fields.scope")}
                  value={command.scope}
                  options={ADMIN_SCOPES.map((value) => ({ value, label: t(`scopes.${value}`) }))}
                  onChange={(value) => {
                    const scope = ADMIN_SCOPES.find((item) => item === value);
                    if (scope) {
                      change({ scope });
                    }
                  }}
                  isDisabled={pending}
                />
              ) : null}
            </>
          ) : null}
          <p className="text-sm text-fg-muted">
            {t("form.scopeSummary", { scope: t(`scopes.${command.scope}`) })}
          </p>
          <TextArea
            label={t("fields.reason")}
            value={command.reason}
            onChange={(reason) => change({ reason })}
            isRequired
            isDisabled={pending}
          />
          {error ? (
            <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
              {t(`errors.${error}`)}
            </p>
          ) : null}
          <p className="text-xs text-fg-muted">{t("form.localOnly")}</p>
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button label={t("actions.cancel")} onClick={onClose} isDisabled={pending} />
            <Button
              type="submit"
              variant={destructive ? "destructive" : "primary"}
              label={t(`workspaceActions.${command.kind}`)}
              isLoading={pending}
            />
          </div>
        </form>
      )}
    </Dialog>
  );
}
