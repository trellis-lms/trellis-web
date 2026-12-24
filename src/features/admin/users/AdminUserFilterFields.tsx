"use client";

import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { GRANTABLE_ROLES } from "@/entities/identityAdmin/grants/roleGrants.constants";
import {
  ADMIN_USER_CREATED_WINDOWS,
  ADMIN_USER_FILTER_ALL,
  ADMIN_USER_SIGN_IN_WINDOWS,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import type { useAdminUserFilters } from "./useAdminUserFilters";

type AdminUserFilterState = ReturnType<typeof useAdminUserFilters>;

/** The directory's choices: in a row from `sm` up, stacked with visible labels in the phone dialog. */
export function AdminUserFilterFields({
  state,
  isLabelHidden = false,
}: {
  state: AdminUserFilterState;
  isLabelHidden?: boolean;
}) {
  const t = useTranslations("adminAccess.userDirectory");
  const { filters, setStatus, setType, setRole, setCreated, setSignedIn } = state;
  const fields = [
    {
      label: t("list.status"),
      all: t("list.allStatuses"),
      value: filters.status,
      options: Object.values(ADMIN_USER_STATUSES).map((value) => ({ value, label: t(`status.${value}`) })),
      onPick: setStatus,
    },
    {
      label: t("list.type"),
      all: t("list.allTypes"),
      value: filters.type,
      options: Object.values(ADMIN_USER_TYPES).map((value) => ({ value, label: t(`type.${value}`) })),
      onPick: setType,
    },
    {
      label: t("list.role"),
      all: t("list.allRoles"),
      value: filters.role,
      options: Object.values(GRANTABLE_ROLES).map((value) => ({ value, label: t(`roles.names.${value}`) })),
      onPick: setRole,
    },
    {
      label: t("list.created"),
      all: t("list.anyCreated"),
      value: filters.created,
      options: Object.values(ADMIN_USER_CREATED_WINDOWS).map((value) => ({
        value,
        label: t(`list.createdWindows.${value}`),
      })),
      onPick: setCreated,
    },
    {
      label: t("list.signedIn"),
      all: t("list.anySignIn"),
      value: filters.signedIn,
      options: Object.values(ADMIN_USER_SIGN_IN_WINDOWS).map((value) => ({
        value,
        label: t(`list.signInWindows.${value}`),
      })),
      onPick: setSignedIn,
    },
  ];
  return fields.map(({ label, all, value, options, onPick }) => (
    <Selector
      key={label}
      label={label}
      isLabelHidden={isLabelHidden}
      size={isLabelHidden ? "sm" : undefined}
      value={value ?? ADMIN_USER_FILTER_ALL}
      options={[{ value: ADMIN_USER_FILTER_ALL, label: all }, ...options]}
      onChange={(next) => onPick(next === ADMIN_USER_FILTER_ALL ? undefined : next)}
    />
  ));
}
