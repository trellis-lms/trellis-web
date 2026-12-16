"use client";

import { useTranslations } from "next-intl";
import { GRANTABLE_ROLES } from "@/entities/identityAdmin/grants/roleGrants.constants";

/** The product name of a role, or the raw backend name for one this screen does not know. */
export function useRoleLabel(): (role: string) => string {
  const t = useTranslations("adminAccess.userDirectory.roles.names");
  return (role) => {
    const known = Object.values(GRANTABLE_ROLES).find((name) => name === role);
    return known ? t(known) : role;
  };
}
