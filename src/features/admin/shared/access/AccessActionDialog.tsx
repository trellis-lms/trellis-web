"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { ADMIN_ROLES, ADMIN_SCOPES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import {
  CAPABILITIES,
  COMMANDS,
  EXPIRY_OPTIONS,
  PREVIEW_DELAY_MS,
  PREVIEW_ERRORS,
  PREVIEW_EXPIRY,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import type { PreviewCommand, PreviewError } from "@/entities/identityAdmin/identityAdmin.types";
import { fieldError } from "@/shared/lib/formStatus";
import { useAdminPreview } from "../providers/AdminPreviewProvider";

const DIALOG_WIDTH = "36rem";
const NO_ROLE = "none";

export function AccessActionDialog({ initial, onClose }: { initial: PreviewCommand; onClose: () => void }) {
  const t = useTranslations("adminAccess");
  const { model, persona, execute, can } = useAdminPreview();
  const [command, setCommand] = useState(initial);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [error, setError] = useState<PreviewError | null>(null);
  const [done, setDone] = useState(false);
  const provisioning = command.kind === COMMANDS.INVITE || command.kind === COMMANDS.CREATE;
  const assignsRole = provisioning || command.kind === COMMANDS.GRANT;
  const target = model.users.find((user) => user.id === command.userId);
  const destructive =
    command.kind === COMMANDS.SUSPEND ||
    command.kind === COMMANDS.REVOKE ||
    command.kind === COMMANDS.REVOKE_SESSION;

  function change(values: Partial<PreviewCommand>) {
    setCommand((current) => ({ ...current, ...values }));
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current || done) {
      return;
    }
    pendingRef.current = true;
    setPending(true);
    setError(null);
    await new Promise<void>((resolve) => setTimeout(resolve, PREVIEW_DELAY_MS));
    const result = execute(command);
    if (result.ok) {
      setDone(true);
    } else {
      setError(result.error);
    }
    pendingRef.current = false;
    setPending(false);
  }

  function close(open: boolean) {
    if (!open && !pendingRef.current) {
      onClose();
    }
  }

  const emailError =
    error === PREVIEW_ERRORS.INVALID_EMAIL || error === PREVIEW_ERRORS.DUPLICATE_EMAIL
      ? t(`errors.${error}`)
      : undefined;

  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t(`actions.${command.kind}`)}
        subtitle={
          target ? t("form.target", { name: target.name, email: target.email }) : t("form.provisioningHint")
        }
        onOpenChange={close}
      />
      {done ? (
        <div className="flex flex-col gap-5 px-4 py-5">
          <p role="status" className="rounded-control bg-success-subtle p-4 text-sm text-success">
            {t(provisioning ? "form.provisioned" : "form.success")}
          </p>
          <Button variant="primary" label={t("actions.done")} onClick={onClose} />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 py-5">
          {!provisioning ? (
            <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
              {t(
                command.kind === COMMANDS.REVOKE_SESSION
                  ? "product.sessionImpact"
                  : command.kind === COMMANDS.SUSPEND || command.kind === COMMANDS.RESTORE
                    ? "product.accountImpact"
                    : "product.roleImpact",
              )}
            </p>
          ) : null}
          {provisioning ? (
            <>
              <TextInput
                label={t("fields.name")}
                value={command.name}
                onChange={(name) => change({ name })}
                isRequired
                isDisabled={pending}
              />
              <TextInput
                label={t("fields.email")}
                type="email"
                value={command.email}
                onChange={(email) => change({ email })}
                status={fieldError(emailError)}
                statusVariant="detached"
                isRequired
                isDisabled={pending}
              />
              <p className="text-xs text-fg-muted">{t("form.activationPolicy")}</p>
            </>
          ) : null}
          {command.kind === COMMANDS.GRANT ? (
            <Selector
              label={t("fields.subject")}
              value={command.userId}
              options={model.users
                .filter((user) => visibleUser(user, persona))
                .map((user) => ({ value: user.id, label: user.name, description: user.email }))}
              onChange={(userId) => change({ userId })}
              isDisabled={pending}
              placeholder={t("fields.selectUser")}
            />
          ) : null}
          {assignsRole ? (
            <>
              <Selector
                label={t(provisioning ? "fields.initialRole" : "fields.role")}
                value={command.role ?? NO_ROLE}
                options={[
                  ...(provisioning ? [{ value: NO_ROLE, label: t("form.noRole") }] : []),
                  ...ADMIN_ROLES.map((role) => ({ value: role.id, label: t(`roles.${role.id}.name`) })),
                ]}
                onChange={(value) =>
                  change({ role: ADMIN_ROLES.find((role) => role.id === value)?.id ?? null })
                }
                isDisabled={pending || !can(CAPABILITIES.ACCESS_WRITE)}
                disabledMessage={!can(CAPABILITIES.ACCESS_WRITE) ? t("form.grantAuthority") : undefined}
              />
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
              {command.role ? (
                <Selector
                  label={t("fields.expiry")}
                  value={command.expiresAt ? EXPIRY_OPTIONS.MONTH : EXPIRY_OPTIONS.NEVER}
                  options={Object.values(EXPIRY_OPTIONS).map((value) => ({
                    value,
                    label: t(`expiry.${value}`),
                  }))}
                  onChange={(value) =>
                    change({ expiresAt: value === EXPIRY_OPTIONS.MONTH ? PREVIEW_EXPIRY : null })
                  }
                  isDisabled={pending}
                />
              ) : null}
            </>
          ) : (
            <p className="rounded-control bg-surface-sunken p-3 text-sm text-fg-muted">
              {t("form.scopeSummary", { scope: t(`scopes.${command.scope}`) })}
            </p>
          )}
          <TextArea
            label={t("fields.reason")}
            description={t("form.reasonHint")}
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
              label={t(`actions.${command.kind}`)}
              isLoading={pending}
            />
          </div>
        </form>
      )}
    </Dialog>
  );
}
