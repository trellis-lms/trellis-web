"use client";

import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { AccountPreviewProfile } from "@/entities/auth/account.types";
import { useThemeMode } from "@/shared/hooks/useThemeMode";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { LockKeyhole, Users, Globe } from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";

export function AccountDetails({ profile }: { profile?: AccountPreviewProfile }) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const theme = useThemeMode();
  const organization = [
    {
      label: t("details.organization"),
      value: profile ? t(`organizations.${profile.organization}`) : t("unavailable"),
    },
    { label: t("details.team"), value: profile ? t(`teams.${profile.team}`) : t("unavailable") },
    { label: t("details.scope"), value: profile ? t(`scopes.${profile.scope}`) : t("unavailable") },
    {
      label: t("details.joined"),
      value: profile ? formatDate(profile.joinedAt, locale) : t("unavailable"),
    },
  ];
  const security = [
    {
      label: t("details.emailVerification"),
      value: profile
        ? t(profile.emailVerified ? "details.verified" : "details.unverified")
        : t("unavailable"),
    },
    {
      label: t("details.lastSignIn"),
      value: profile ? formatDateTime(profile.lastSignInAt, locale) : t("unavailable"),
    },
  ];
  return (
    <div className="grid items-stretch gap-5 md:grid-cols-2">
      <section className="overflow-hidden rounded-card border border-border bg-surface">
        <h2 className="flex items-center gap-3 border-b border-border bg-canvas px-5 py-4 text-base font-semibold md:px-6">
          <IconTile icon={Users} />
          {t("details.organizationTitle")}
        </h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 p-5 md:p-6">
          {organization.map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="text-xs text-fg-muted">{item.label}</dt>
              <dd className="mt-1 text-sm font-medium break-words">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="overflow-hidden rounded-card border border-border bg-surface">
        <h2 className="flex items-center gap-3 border-b border-border bg-canvas px-5 py-4 text-base font-semibold md:px-6">
          <IconTile icon={LockKeyhole} />
          {t("details.securityTitle")}
        </h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 p-5 md:p-6">
          {security.map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="text-xs text-fg-muted">{item.label}</dt>
              <dd className="mt-1 text-sm font-medium break-words">{item.value}</dd>
            </div>
          ))}
          <div>
            <dt className="flex items-center gap-1 text-xs text-fg-muted">
              <Icon icon={Globe} size="xsm" />
              {t("details.language")}
            </dt>
            <dd className="mt-1 text-sm font-medium">{tCommon(`locale.${locale}`)}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">{t("details.appearance")}</dt>
            <dd className="mt-1 text-sm font-medium">{t(`themes.${theme}`)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
