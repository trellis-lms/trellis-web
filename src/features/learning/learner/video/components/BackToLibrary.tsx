"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ArrowLeft } from "@/ui/icons/lucide";

export function BackToLibrary() {
  const t = useTranslations("videoStudy");
  return (
    <Button
      variant="primary"
      href={VIDEO_STUDY_ROUTES.library}
      label={t("focus.backToLibrary")}
      icon={<Icon icon={ArrowLeft} size="sm" />}
    />
  );
}
