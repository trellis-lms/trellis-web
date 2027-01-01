"use client";

import { useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { useMailSettings } from "@/entities/adminMail/mailSettings.queries";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell, SCREEN_STATES } from "@/ui/layout/PageShell";
import { MailSettingsForm } from "./MailSettingsForm";
import { MailStatus } from "./MailStatus";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";

const BANNER_TONES = { WARNING: "warning" } as const;

export function AdminMailSettingsPage() {
  return (
    <RequirePermission permission={PERMISSIONS.MAIL_SETTINGS_MANAGE}>
      <MailSettingsScreen />
    </RequirePermission>
  );
}

function MailSettingsScreen() {
  const t = useTranslations("adminEmail");
  const query = useMailSettings();
  return (
    <PageShell
      title={t("title")}
      description={t("description")}
      // A failed refresh keeps the loaded page, so an unsaved draft survives it.
      state={query.data ? SCREEN_STATES.READY : screenStateOf(query)}
      loading={
        <LoadingRegion>
          <FormSkeleton count={4} />
        </LoadingRegion>
      }
      error={
        <ErrorState
          title={t("load.error")}
          description={t("load.errorDescription")}
          retryLabel={t("load.retry")}
          onRetry={() => void query.refetch()}
        />
      }
    >
      {query.data ? (
        <div className="flex max-w-2xl min-w-0 flex-col gap-6">
          {query.isError ? <Banner status={BANNER_TONES.WARNING} title={t("load.stale")} /> : null}
          <MailStatus settings={query.data} />
          <MailSettingsForm settings={query.data} />
        </div>
      ) : null}
    </PageShell>
  );
}
