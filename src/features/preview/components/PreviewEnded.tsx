"use client";

import { useTranslations } from "next-intl";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Clock } from "@/ui/icons/lucide";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";

/** The preview is over: ended, expired, or no longer valid for this sign-in. The way out is Studio. */
export function PreviewEnded() {
  const t = useTranslations("preview.ended");
  return (
    <EmptyState
      icon={<Icon icon={Clock} size="lg" />}
      title={t("title")}
      description={t("description")}
      actions={<Button variant="primary" href={STUDIO_ROUTES.studio} label={t("back")} />}
    />
  );
}
