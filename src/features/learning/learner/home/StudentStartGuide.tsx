"use client";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { useTranslations } from "next-intl";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { StartGuide } from "@/features/learning/shared/onboarding/StartGuide";
import type { StudentGuide } from "./useStudentStartGuide";

export function StudentStartGuide({ guide }: { guide: StudentGuide }) {
  const t = useTranslations("learnerClasses.home.start");
  const steps = guide.steps.map((step) => ({
    ...step,
    title: t(`steps.${step.key}.title`),
    description: t(`steps.${step.key}.description`),
    action: t(`steps.${step.key}.action`),
  }));
  const done = steps.filter((step) => step.done).length;
  return (
    <StartGuide
      title={t("title")}
      description={t("description")}
      progressLabel={t("progress", { done, total: steps.length })}
      doneLabel={t("done")}
      hideLabel={t("hide")}
      steps={steps}
      onHide={guide.onHide}
      tourLink={<TourLink role={START_GUIDE_ROLES.STUDENT} />}
    />
  );
}
