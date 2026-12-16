"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import {
  ADMIN_USER_ERROR_MESSAGES,
  ADMIN_USER_REASON_MAX_LENGTH,
  USER_ACTIONS,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import {
  useRestoreAdminUser,
  useRevokeAdminUserSession,
  useRevokeAdminUserSessions,
  useSuspendAdminUser,
} from "@/entities/identityAdmin/users/adminUsers.queries";
import type { AdminUserDetail } from "@/entities/identityAdmin/users/adminUsers.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { fieldError } from "@/shared/lib/formStatus";

const DIALOG_WIDTH = "34rem";

/** What the administrator chose; ending one session also says which one. */
export type UserActionRequest =
  | {
      kind: typeof USER_ACTIONS.SUSPEND | typeof USER_ACTIONS.RESTORE | typeof USER_ACTIONS.REVOKE_SESSIONS;
    }
  | { kind: typeof USER_ACTIONS.REVOKE_SESSION; sessionId: string };

type Props = {
  user: AdminUserDetail;
  request: UserActionRequest;
  onClose: () => void;
  /** Called with the confirmation text once the backend has accepted the action. */
  onDone: (notice: string) => void;
};

const DESTRUCTIVE_ACTIONS: readonly string[] = [
  USER_ACTIONS.SUSPEND,
  USER_ACTIONS.REVOKE_SESSIONS,
  USER_ACTIONS.REVOKE_SESSION,
];

/** Every lifecycle action asks for a reason first; the backend records it with the action. */
export function UserActionDialog({ user, request, onClose, onDone }: Props) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const trimmed = reason.trim();

  const suspend = useSuspendAdminUser(user.id, trimmed);
  const restore = useRestoreAdminUser(user.id, trimmed);
  const revokeSessions = useRevokeAdminUserSessions(user.id, trimmed);
  const revokeSession = useRevokeAdminUserSession(
    user.id,
    request.kind === USER_ACTIONS.REVOKE_SESSION ? request.sessionId : "",
    trimmed,
  );
  const action = {
    [USER_ACTIONS.SUSPEND]: suspend,
    [USER_ACTIONS.RESTORE]: restore,
    [USER_ACTIONS.REVOKE_SESSIONS]: revokeSessions,
    [USER_ACTIONS.REVOKE_SESSION]: revokeSession,
  }[request.kind];

  const reasonError = !trimmed
    ? t("dialog.reasonRequired")
    : trimmed.length > ADMIN_USER_REASON_MAX_LENGTH
      ? t("dialog.reasonTooLong", { max: ADMIN_USER_REASON_MAX_LENGTH })
      : undefined;
  const failure = action.isError
    ? getApiErrorMessage(action.error, tAll, {
        codeMessages: ADMIN_USER_ERROR_MESSAGES,
        fallback: "adminAccess.userDirectory.errors.failed",
      })
    : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (reasonError || action.isPending) return;
    action.mutate(trimmed, { onSuccess: () => onDone(t(`notice.${request.kind}`)) });
  }

  function changeOpen(open: boolean) {
    // A request in flight cannot be taken back, so the dialog stays until it answers.
    if (!open && !action.isPending) onClose();
  }

  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t(`dialog.${request.kind}Title`)}
        subtitle={
          user.email
            ? t("dialog.target", { name: user.displayName, email: user.email })
            : t("dialog.targetNoEmail", { name: user.displayName })
        }
        onOpenChange={changeOpen}
      />
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 py-5">
        <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
          {t(`dialog.${request.kind}Impact`)}
        </p>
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
        {failure ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {failure}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("actions.cancel")} onClick={onClose} isDisabled={action.isPending} />
          <Button
            type="submit"
            variant={DESTRUCTIVE_ACTIONS.includes(request.kind) ? "destructive" : "primary"}
            label={t(`actions.${request.kind}`)}
            isLoading={action.isPending}
          />
        </div>
      </form>
    </Dialog>
  );
}
