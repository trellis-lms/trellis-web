"use client";

import { useTranslations } from "next-intl";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan, useMe } from "@/entities/auth/auth.queries";
import { ADMIN_USER_PROTECTIONS } from "@/entities/identityAdmin/users/adminUsers.constants";
import type { AdminUserSummary } from "@/entities/identityAdmin/users/adminUsers.types";

/** Absent when the viewer may never do it; `blocked` says why it cannot be done to this account. */
export type AccountAction = { blocked?: string } | undefined;

/** The backend refuses the same cases; this only says why before the click. */
export function useAccountActions() {
  const t = useTranslations("adminAccess.userDirectory.protection");
  const { can } = useCan();
  const me = useMe();

  return (user: AdminUserSummary): { edit: AccountAction; remove: AccountAction } => {
    const { protection } = user;
    // The last administrator can still have a wrong name corrected.
    const editBlock =
      protection && protection !== ADMIN_USER_PROTECTIONS.LAST_ADMIN ? t(protection) : undefined;
    const removeBlock = me.data?.id === user.id ? t("SELF") : protection ? t(protection) : undefined;

    return {
      edit: can(PERMISSIONS.USER_MANAGE) ? { blocked: editBlock } : undefined,
      remove: can(PERMISSIONS.USER_DELETE) ? { blocked: removeBlock } : undefined,
    };
  };
}
