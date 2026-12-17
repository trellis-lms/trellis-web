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
  const rows = profile
    ? [
        {
          key: "organization",
          label: t("details.organization"),
          value: t(`organizations.${profile.organization}`),
        },
        { key: "team", label: t("details.team"), value: t(`teams.${profile.team}`) },
        { key: "scope", label: t("details.scope"), value: t(`scopes.${profile.scope}`) },
        { key: "joined", label: t("details.joined"), value: formatDate(profile.joinedAt, locale) },
        {
          key: "verification",
          label: t("details.emailVerification"),
          value: t(profile.emailVerified ? "details.verified" : "details.unverified"),
        },
        {
          key: "lastSignIn",
          label: t("details.lastSignIn"),
          value: formatDateTime(profile.lastSignInAt, locale),
        },
      ]
    : [];

  // Facts the backend does not send yet are left out rather than listed as "not provided".
  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader title={t("profile.title")} description={t("profile.description")} />
      <div className="flex min-w-0 items-center gap-4 border-b border-border pb-5">
        <Avatar name={name} size={ACCOUNT_AVATAR_SIZE} tooltip={false} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <Text type="large" weight="semibold" maxLines={1}>
            {name}
          </Text>
          <Text type="supporting" color="secondary" maxLines={1}>
            {user.email}
          </Text>
          {profile ? (
            <Text type="supporting" color="secondary">
              {t(`roles.${profile.role}`)}
            </Text>
          ) : null}
        </div>
      </div>
      {rows.map((row) => (
        <SettingsRow key={row.key} label={row.label} description={row.value} />
      ))}
    </div>
  );
}
