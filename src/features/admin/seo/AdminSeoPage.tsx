"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useSeoSettings } from "@/entities/seo/seo.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";
import { SeoForm } from "./SeoForm";

export function AdminSeoPage() {
  return (
    <RequirePermission permission={PERMISSIONS.SEO_MANAGE}>
      <SeoSettings />
    </RequirePermission>
  );
}

function SeoSettings() {
  const t = useTranslations();
  const query = useSeoSettings();
  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader
        title={t("adminAccess.seo.title")}
        description={t("adminAccess.seo.description")}
      />
      {query.data ? (
        <SeoForm current={query.data} />
      ) : query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-danger">{getApiErrorMessage(query.error, t)}</p>
          <Button
            variant="secondary"
            label={t("common.actions.retry")}
            onClick={() => void query.refetch()}
          />
        </div>
      ) : (
        <LoadingRegion>
          <FormSkeleton />
        </LoadingRegion>
      )}
    </div>
  );
}
