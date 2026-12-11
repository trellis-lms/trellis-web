"use client";

import { useTranslations } from "next-intl";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import type { AccountState } from "@/entities/identityAdmin/identityAdmin.types";
const STATUS_VARIANTS: Record<AccountState, BadgeVariant> = {
  active: "success",
  invited: "warning",
  suspended: "error",
};
export function AdminStatus({ state }: { state: AccountState }) {
  const t = useTranslations("adminAccess");
  return <Badge variant={STATUS_VARIANTS[state]} label={t(`accountStates.${state}`)} />;
}
