"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PASSWORD_LENGTH } from "@/entities/auth/auth.constants";
import {
  ADMIN_USER_ERROR_MESSAGES,
  ADMIN_USER_REASON_MAX_LENGTH,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import { generateTemporaryPassword } from "@/entities/identityAdmin/users/adminUsers.password";
import { useSetAdminUserPassword } from "@/entities/identityAdmin/users/adminUsers.queries";
import type { AdminUserDetail } from "@/entities/identityAdmin/users/adminUsers.types";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { fieldError } from "@/shared/lib/formStatus";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

const DIALOG_WIDTH = "34rem";

type Props = { user: AdminUserDetail; onClose: () => void; onDone: () => void };

/** Gives an account a temporary password. It is shown here once and never read back. */
export function SetPasswordDialog({ user, onClose, onDone }: Props) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const locale = useLocale() as Locale;
  const showToast = useAppToast();
  const [password, setPassword] = useState("");
  const [isShown, setShown] = useState(false);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const trimmed = reason.trim();
  const action = useSetAdminUserPassword(user.id, password, trimmed, locale);

  const passwordError =
    password.length < PASSWORD_LENGTH.MIN || password.length > PASSWORD_LENGTH.MAX
      ? t("password.length", PASSWORD_LENGTH)
      : undefined;
  const reasonError = !trimmed
    ? t("dialog.reasonRequired")
    : trimmed.length > ADMIN_USER_REASON_MAX_LENGTH
      ? t("dialog.reasonTooLong", { max: ADMIN_USER_REASON_MAX_LENGTH })
      : undefined;
  const serverError = action.error
    ? getApiErrorMessage(action.error, tAll, {
        codeMessages: ADMIN_USER_ERROR_MESSAGES,
        fallback: "adminAccess.userDirectory.errors.failed",
      })
    : undefined;

  function change(value: string) {
    setPassword(value);
    action.reset();
  }

  function copy() {
    void navigator.clipboard.writeText(password).then(
      () => showToast({ body: t("password.copied") }),
      () => showToast({ body: t("password.copyFailed"), tone: TOAST_TONES.ERROR }),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (passwordError || reasonError || action.isPending) return;
    action.mutate(trimmed, {
      onSuccess: () => {
        showToast({ body: t("notice.setPassword") });
        onDone();
      },
    });
  }

  function changeOpen(open: boolean) {
    // A request in flight cannot be taken back, so the dialog stays until it answers.
    if (!open && !action.isPending) onClose();
  }

  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t("dialog.setPasswordTitle")}
        subtitle={t("dialog.target", { name: user.displayName, email: user.email ?? "" })}
        onOpenChange={changeOpen}
      />
      <form onSubmit={submit} noValidate autoComplete="off" className="flex flex-col gap-4 px-4 py-5">
        <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
          {t("dialog.setPasswordImpact")}
        </p>
        <div className="flex flex-col gap-2">
          <TextInput
            label={t("password.label")}
            description={t("password.length", PASSWORD_LENGTH)}
            type={isShown ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={change}
            isRequired
            isDisabled={action.isPending}
            status={fieldError((submitted ? passwordError : undefined) ?? serverError)}
            statusVariant="detached"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              label={t(isShown ? "password.hide" : "password.show")}
              onClick={() => setShown(!isShown)}
            />
            <Button
              size="sm"
              label={t("password.generate")}
              isDisabled={action.isPending}
              onClick={() => {
                change(generateTemporaryPassword());
                setShown(true);
              }}
            />
            <Button size="sm" label={t("password.copy")} isDisabled={!password} onClick={copy} />
          </div>
        </div>
        <TextArea
          label={t("dialog.reason")}
          description={t("dialog.reasonHint", { max: ADMIN_USER_REASON_MAX_LENGTH })}
          value={reason}
          onChange={setReason}
          isRequired
          isDisabled={action.isPending}
          rows={3}
          status={submitted ? fieldError(reasonError) : undefined}
          statusVariant="detached"
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("actions.cancel")} onClick={onClose} isDisabled={action.isPending} />
          <Button
            type="submit"
            variant="destructive"
            label={t("actions.setPassword")}
            isLoading={action.isPending}
          />
        </div>
      </form>
    </Dialog>
  );
}
