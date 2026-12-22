"use client";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { useTranslations } from "next-intl";
import { isStartGuideHidden, START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { StartGuide, type StartStep } from "@/features/learning/shared/onboarding/StartGuide";
import type { InstructorContextValue } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { BookOpenCheck, Clapperboard, NotebookPen, UserPlus } from "@/ui/icons/lucide";

type StudentStep = Omit<StartStep, "key" | "title" | "description" | "action"> & {
  key: "join" | "video" | "words" | "practice";
};

/** A student can learn alone from day one, so only the first step needs a teacher's code. */
export function studentStartSteps(preview: InstructorContextValue, classCount: number): StudentStep[] {
  const learnerId = learnerMemberId(preview.learnerIdentity.id);
  const mine = <T extends { learnerId: string }>(items: readonly T[]) =>
    items.some((item) => item.learnerId === learnerId);
  const { model } = preview;
  return [
    { key: "join", icon: UserPlus, href: LEARNING_ROUTES.myClasses, done: classCount > 0 },
    {
      key: "video",
      icon: Clapperboard,
      href: VIDEO_STUDY_ROUTES.library,
      done: mine(model.exerciseAttempts) || mine(model.videoProgress),
    },
    { key: "words", icon: BookOpenCheck, href: LEARNING_ROUTES.review, done: mine(model.reviewCards) },
    {
      key: "practice",
      icon: NotebookPen,
      href: LEARNING_ROUTES.practiceNew,
      done: mine(model.selfStudySets),
    },
  ];
}

export function isStudentGuideOpen(preview: InstructorContextValue, classCount: number): boolean {
  const learnerId = learnerMemberId(preview.learnerIdentity.id);
  return (
    !isStartGuideHidden(preview.model, START_GUIDE_ROLES.STUDENT, learnerId) &&
    studentStartSteps(preview, classCount).some((step) => !step.done)
  );
}

export function StudentStartGuide({
  preview,
  classCount,
}: {
  preview: InstructorContextValue;
  classCount: number;
}) {
  const t = useTranslations("learnerClasses.home.start");
  const steps = studentStartSteps(preview, classCount).map((step) => ({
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
      onHide={() => preview.hideStartGuide(START_GUIDE_ROLES.STUDENT)}
      tourLink={<TourLink role={START_GUIDE_ROLES.STUDENT} />}
    />
  );
}
