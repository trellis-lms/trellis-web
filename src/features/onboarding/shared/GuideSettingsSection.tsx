"use client";

import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { useTranslations } from "next-intl";
import { Heading } from "@astryxdesign/core/Text";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import type { AuthUser } from "@/entities/auth/auth.types";
import { GUIDE_KEYS, GUIDE_ROLES } from "@/entities/guides/guides.constants";
import { useGuidePreferences } from "@/entities/guides/guides.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";
import { GuideSettingsRow } from "./GuideSettingsRow";
import { GUIDES } from "./guides.registry";
import { isOnboardingReleased } from "./onboarding.role";

/** Account > Guides: every guide of the roles the person holds, each with its switch. */
export function GuideSettingsSection({ user }: { user: AuthUser }) {
  const t = useTranslations("onboarding"),
    tRoot = useTranslations();
  const { can } = useCan();
  const preferences = useGuidePreferences();
  // The review guide reads the review totals, which close with the review screens.
  const isReviewOpen = useIsRouteOpen(LEARNING_ROUTES.review);
  const roles = Object.values(GUIDE_ROLES).filter(
    (role) => (role !== GUIDE_ROLES.TEACHER || can(PERMISSIONS.TEACH)) && isOnboardingReleased(role),
  );

  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader title={t("settings.title")} description={t("settings.description")} />
      {preferences.isError ? (
        <ErrorState
          title={t("settings.loadFailed")}
          description={getApiErrorMessage(preferences.error, tRoot)}
          retryLabel={tRoot("common.actions.retry")}
          onRetry={() => void preferences.refetch()}
        />
      ) : !preferences.data ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : (
        roles.map((role) => (
          <section key={role} aria-label={t(`roles.${role}`)} className="mb-6 min-w-0">
            <Heading level={3}>{t(`roles.${role}`)}</Heading>
            {GUIDES.filter(
              (entry) => entry.role === role && (isReviewOpen || entry.key !== GUIDE_KEYS.REVIEW),
            ).map((entry) => (
              <GuideSettingsRow key={entry.key} entry={entry} name={user.displayName} />
            ))}
          </section>
        ))
      )}
    </div>
  );
}
