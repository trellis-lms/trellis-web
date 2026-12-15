"use client";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { PersonalClassEnrollment } from "./PersonalClassEnrollment";
import { useOptionalInstructorPreview } from "../../studio/shared/preview/InstructorPreviewContext";
export function LearningClassesPage() {
  const t = useTranslations("teaching.enrollment");
  const preview = useOptionalInstructorPreview();
  return preview ? (
    <PersonalClassEnrollment />
  ) : (
    <EmptyState title={t("title")} description={t("description")} />
  );
}
