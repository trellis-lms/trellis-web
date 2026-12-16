"use client";

import { useTranslations } from "next-intl";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { SearchX } from "@/ui/icons/lucide";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";

/** Unknown, or not yours: both look the same to the person asking. */
export function PreviewNotFound() {
  const t = useTranslations("preview.notFound");
  return (
    <EmptyState
      icon={<Icon icon={SearchX} size="lg" />}
      title={t("title")}
      description={t("description")}
      actions={<Button variant="primary" href={STUDIO_ROUTES.studio} label={t("back")} />}
    />
  );
}
