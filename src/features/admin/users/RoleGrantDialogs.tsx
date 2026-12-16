"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import {
  ROLE_GRANT_ERROR_MESSAGES,
  GRANTABLE_ROLES,
} from "@/entities/identityAdmin/grants/roleGrants.constants";
import { useGrantRole, useRevokeRoleGrant } from "@/entities/identityAdmin/grants/roleGrants.queries";
import type { RoleGrant } from "@/entities/identityAdmin/grants/roleGrants.types";
import { ADMIN_USER_ERROR_MESSAGES } from "@/entities/identityAdmin/users/adminUsers.constants";
import type { AdminUserDetail } from "@/entities/identityAdmin/users/adminUsers.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useRoleLabel } from "./useRoleLabel";

const DIALOG_WIDTH = "30rem";
const ERROR_MESSAGES = { ...ADMIN_USER_ERROR_MESSAGES, ...ROLE_GRANT_ERROR_MESSAGES };
const FAILED_MESSAGE = "adminAccess.userDirectory.errors.failed";

type GrantProps = {
  user: AdminUserDetail;
  onClose: () => void;
  onDone: (notice: string) => void;
};

/** Hands the account one role at the global scope. Only roles it does not already hold are offered. */
export function GrantRoleDialog({ user, onClose, onDone }: GrantProps) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const roleLabel = useRoleLabel();
  const available = Object.values(GRANTABLE_ROLES).filter((role) => !user.globalRoles.includes(role));
  const [role, setRole] = useState<string>(available[0] ?? "");
  const grant = useGrantRole({ subjectType: user.type, subjectId: user.id }, role);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || grant.isPending) return;
    grant.mutate(undefined, { onSuccess: () => onDone(t("notice.grant")) });
  }
  function changeOpen(open: boolean) {
    if (!open && !grant.isPending) onClose();
  }

  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t("dialog.grantTitle")}
        subtitle={t("dialog.targetNoEmail", { name: user.displayName })}
        onOpenChange={changeOpen}
      />
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 py-5">
        {available.length ? (
          <>
            <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t("roles.grantHint")}</p>
            <Selector
              label={t("roles.pickRole")}
              value={role}
              options={available.map((value) => ({ value, label: roleLabel(value) }))}
              onChange={setRole}
              isDisabled={grant.isPending}
            />
          </>
        ) : (
          <p className="text-sm text-fg-muted">{t("roles.noRolesLeft")}</p>
        )}
        {grant.isError ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {getApiErrorMessage(grant.error, tAll, {
              codeMessages: ERROR_MESSAGES,
              fallback: FAILED_MESSAGE,
            })}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("actions.cancel")} onClick={onClose} isDisabled={grant.isPending} />
          <Button
            type="submit"
            variant="primary"
            label={t("actions.confirmGrant")}
            isLoading={grant.isPending}
            isDisabled={!role}
          />
        </div>
      </form>
    </Dialog>
  );
}

type RevokeProps = {
  grant: RoleGrant;
  onClose: () => void;
  onDone: (notice: string) => void;
};

/** Takes one grant away. The contract has no reason field for it, so this only asks to confirm. */
export function RevokeGrantDialog({ grant, onClose, onDone }: RevokeProps) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const roleLabel = useRoleLabel();
  const revoke = useRevokeRoleGrant();

  function changeOpen(open: boolean) {
    if (!open && !revoke.isPending) onClose();
  }

  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t("dialog.revokeGrantTitle")}
        subtitle={roleLabel(grant.role)}
        onOpenChange={changeOpen}
      />
      <div className="flex flex-col gap-4 px-4 py-5">
        <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
          {t("dialog.revokeGrantImpact", { role: roleLabel(grant.role) })}
        </p>
        {revoke.isError ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {getApiErrorMessage(revoke.error, tAll, {
              codeMessages: ERROR_MESSAGES,
              fallback: FAILED_MESSAGE,
            })}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("actions.cancel")} onClick={onClose} isDisabled={revoke.isPending} />
          <Button
            variant="destructive"
            label={t("actions.confirmRevokeGrant")}
            isLoading={revoke.isPending}
            onClick={() => revoke.mutate(grant.id, { onSuccess: () => onDone(t("notice.revokeGrant")) })}
          />
        </div>
      </div>
    </Dialog>
  );
}
