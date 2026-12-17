"use client";

import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Text } from "@astryxdesign/core/Text";
import { ACCOUNT_AVATAR_SIZE } from "@/entities/auth/account.constants";
import type { AccountPreviewProfile } from "@/entities/auth/account.types";
import type { AuthUser } from "@/entities/auth/auth.types";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { SettingsRow } from "@/ui/layout/SettingsRow";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";

/** Who the account is: name, email, and the organization and security facts the backend has. */
export function AccountProfileSection({
  user,
  profile,
}: {
  user: AuthUser;
  profile?: AccountPreviewProfile;
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const name = user.displayName || t("profile.fallbackName");
  const unavailable = t("unavailable");
  const rows = [
    { key: "email", label: t("fields.email"), value: user.email },
    {
      key: "organization",
      label: t("details.organization"),
      value: profile ? t(`organizations.${profile.organization}`) : unavailable,
    },
    { key: "team", label: t("details.team"), value: profile ? t(`teams.${profile.team}`) : unavailable },
    { key: "scope", label: t("details.scope"), value: profile ? t(`scopes.${profile.scope}`) : unavailable },
    {
      key: "joined",
      label: t("details.joined"),
      value: profile ? formatDate(profile.joinedAt, locale) : unavailable,
    },
    {
      key: "verification",
      label: t("details.emailVerification"),
      value: profile ? t(profile.emailVerified ? "details.verified" : "details.unverified") : unavailable,
    },
    {
      key: "lastSignIn",
      label: t("details.lastSignIn"),
      value: profile ? formatDateTime(profile.lastSignInAt, locale) : unavailable,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader title={t("profile.title")} description={t("profile.description")} />
      <SettingsRow
        label={t("fields.displayName")}
        description={profile ? t(`roles.${profile.role}`) : undefined}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={name} size={ACCOUNT_AVATAR_SIZE} tooltip={false} />
          <Text type="body" weight="medium" maxLines={2}>
            {name}
          </Text>
        </div>
      </SettingsRow>
      {rows.map((row) => (
        <SettingsRow key={row.key} label={row.label}>
          <Text type="body" className="break-words">
            {row.value}
          </Text>
        </SettingsRow>
      ))}
    </div>
  );
}
