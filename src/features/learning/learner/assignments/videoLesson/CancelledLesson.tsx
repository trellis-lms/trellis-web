"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";

/** An assignment the teacher took back, reached from an old notice or a link. */
export function CancelledLesson() {
  const t = useTranslations("videoLessons.student");
  return (
    <EmptyState
      title={t("cancelledTitle")}
      description={t("cancelledNote")}
      actions={<Button variant="secondary" label={t("toAssignments")} href={LEARNING_ROUTES.assignments} />}
    />
  );
}
