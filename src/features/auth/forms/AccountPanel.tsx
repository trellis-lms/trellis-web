"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useMe } from "@/entities/auth/auth.queries";
import { ACCOUNT_PREVIEW_ROLES } from "@/entities/auth/account.constants";
import { accountPreviewProfile } from "@/entities/auth/account.fixtures";
import { CircleHelp, CircleUserRound, ShieldCheck, SlidersHorizontal } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { SettingsLayout, type SettingsNavItem } from "@/ui/layout/SettingsLayout";
import { AccountAccess } from "./AccountAccess";
import { AccountPreferencesSection } from "./AccountPreferencesSection";
import { AccountProfileSection } from "./AccountProfileSection";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";
import { SettingsSkeleton } from "@/ui/loading/SkeletonShapes";

const GuideSettingsSection = dynamic(
  () => import("@/features/onboarding/shared/GuideSettingsSection").then((mod) => mod.GuideSettingsSection),
  {
    loading: () => (
      <LoadingRegion>
        <BlockSkeleton className="h-64" />
      </LoadingRegion>
    ),
  },
);

const ACCOUNT_SECTIONS = {
  PROFILE: "profile",
  ACCESS: "access",
  PREFERENCES: "preferences",
  GUIDES: "guides",
} as const;
type AccountSection = (typeof ACCOUNT_SECTIONS)[keyof typeof ACCOUNT_SECTIONS];

const SECTION_ICONS = {
  [ACCOUNT_SECTIONS.PROFILE]: CircleUserRound,
  [ACCOUNT_SECTIONS.ACCESS]: ShieldCheck,
  [ACCOUNT_SECTIONS.PREFERENCES]: SlidersHorizontal,
  [ACCOUNT_SECTIONS.GUIDES]: CircleHelp,
};

/** Account data stays owned by useMe; the access section displays grants without changing them. */
export function AccountPanel({ isPreview = false }: { isPreview?: boolean }) {
  const t = useTranslations("account");
  const { data: me } = useMe();
  const [section, setSection] = useState<AccountSection>(ACCOUNT_SECTIONS.PROFILE);
  if (!me)
    return (
      <LoadingRegion>
        <SettingsSkeleton />
      </LoadingRegion>
    );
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
    <PageShell title={t("title")} description={t("description")}>
      {profile ? <p className="mb-6 text-sm text-fg-muted">{t("previewNote")}</p> : null}
      <SettingsLayout navLabel={t("sections.label")} items={items}>
        {section === ACCOUNT_SECTIONS.PROFILE ? <AccountProfileSection user={me} profile={profile} /> : null}
        {section === ACCOUNT_SECTIONS.ACCESS ? (
          <AccountAccess key={me.id} user={me} fullAdmin={fullAdmin} />
        ) : null}
        {section === ACCOUNT_SECTIONS.PREFERENCES ? <AccountPreferencesSection /> : null}
        {section === ACCOUNT_SECTIONS.GUIDES ? <GuideSettingsSection user={me} /> : null}
      </SettingsLayout>
    </PageShell>
  );
}
