"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useMe } from "@/entities/auth/auth.queries";
import { ACCOUNT_PREVIEW_ROLES } from "@/entities/auth/account.constants";
import { accountPreviewProfile } from "@/entities/auth/account.fixtures";
import { useLandingHref } from "@/features/shell/useEntryHref";
import { ArrowLeft, CircleUserRound, ShieldCheck, SlidersHorizontal } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { SettingsLayout, type SettingsNavItem } from "@/ui/layout/SettingsLayout";
import { AccountAccess } from "./AccountAccess";
import { AccountPreferencesSection } from "./AccountPreferencesSection";
import { AccountProfileSection } from "./AccountProfileSection";

const ACCOUNT_SECTIONS = { PROFILE: "profile", ACCESS: "access", PREFERENCES: "preferences" } as const;
type AccountSection = (typeof ACCOUNT_SECTIONS)[keyof typeof ACCOUNT_SECTIONS];

const SECTION_ICONS = {
  [ACCOUNT_SECTIONS.PROFILE]: CircleUserRound,
  [ACCOUNT_SECTIONS.ACCESS]: ShieldCheck,
  [ACCOUNT_SECTIONS.PREFERENCES]: SlidersHorizontal,
};

/** Account data stays owned by useMe; the access section displays grants without changing them. */
export function AccountPanel({ isPreview = false }: { isPreview?: boolean }) {
  const t = useTranslations("account");
  const landing = useLandingHref();
  const { data: me } = useMe();
  const [section, setSection] = useState<AccountSection>(ACCOUNT_SECTIONS.PROFILE);
  if (!me) return <Skeleton className="h-80 w-full rounded-card" />;
  const profile = isPreview ? accountPreviewProfile(me.id) : undefined;
  const fullAdmin = profile?.role === ACCOUNT_PREVIEW_ROLES.ADMIN;

  const items: SettingsNavItem[] = Object.values(ACCOUNT_SECTIONS).map((key) => ({
    key,
    label: t(`sections.${key}`),
    icon: SECTION_ICONS[key],
    onSelect: () => setSection(key),
    isSelected: section === key,
  }));

  return (
    <PageShell
      title={t("title")}
      description={t("description")}
      actions={
        <Button
          variant="ghost"
          href={landing}
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("backToLearning")}
        />
      }
    >
      {profile ? <p className="mb-6 text-sm text-fg-muted">{t("previewNote")}</p> : null}
      <SettingsLayout navLabel={t("sections.label")} items={items}>
        {section === ACCOUNT_SECTIONS.PROFILE ? <AccountProfileSection user={me} profile={profile} /> : null}
        {section === ACCOUNT_SECTIONS.ACCESS ? (
          <AccountAccess key={me.id} user={me} fullAdmin={fullAdmin} />
        ) : null}
        {section === ACCOUNT_SECTIONS.PREFERENCES ? <AccountPreferencesSection /> : null}
      </SettingsLayout>
    </PageShell>
  );
}
