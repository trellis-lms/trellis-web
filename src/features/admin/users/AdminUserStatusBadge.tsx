"use client";

import { useTranslations } from "next-intl";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { ADMIN_USER_STATUSES } from "@/entities/identityAdmin/users/adminUsers.constants";
import type { AdminUserStatus } from "@/entities/identityAdmin/users/adminUsers.types";

const STATUS_VARIANTS: Record<AdminUserStatus, BadgeVariant> = {
  [ADMIN_USER_STATUSES.ACTIVE]: "success",
  [ADMIN_USER_STATUSES.PENDING_VERIFICATION]: "warning",
  [ADMIN_USER_STATUSES.DISABLED]: "error",
};

/** The API says DISABLED; the copy says "Suspended". */
export function AdminUserStatusBadge({ status }: { status: AdminUserStatus }) {
  const t = useTranslations("adminAccess.userDirectory.status");
  return <Badge variant={STATUS_VARIANTS[status]} label={t(status)} />;
}
