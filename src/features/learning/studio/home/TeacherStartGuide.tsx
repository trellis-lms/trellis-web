"use client";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { useTranslations } from "next-intl";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { isStartGuideHidden, START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { StartGuide, type StartStep } from "@/features/learning/shared/onboarding/StartGuide";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Clapperboard, PenLine, Send, UserPlus, Users } from "@/ui/icons/lucide";
import { teacherExams } from "../assessments/catalog/examCatalog.utils";
import type { InstructorContextValue } from "../shared/preview/InstructorPreviewContext";

type TeacherStep = Omit<StartStep, "key" | "title" | "description" | "action"> & {
  key: "class" | "invite" | "exam" | "assign" | "video";
};

/** The five things that turn an empty teaching space into a working one, ticked off from the store. */
export function teacherStartSteps(preview: InstructorContextValue): TeacherStep[] {
  const classes = preview.model.teachingCohorts.filter(
    (group) => canReadTeachingCohort(preview.persona, group) && !group.personal.archived,
  );
  const exams = teacherExams(preview.model, preview.userId);
  const firstClass = classes[0];
  const firstExam = exams[0];
  return [
    { key: "class", icon: Users, href: STUDIO_ROUTES.studioNewCohort, done: classes.length > 0 },
    {
      key: "invite",
      icon: UserPlus,
      href: firstClass ? STUDIO_ROUTES.studioCohort(firstClass.id) : STUDIO_ROUTES.studioCohorts,
      done: classes.some((group) => group.members.length > 0),
    },
    { key: "exam", icon: PenLine, href: STUDIO_ROUTES.studioAssessmentFromText, done: exams.length > 0 },
    {
      key: "assign",
      icon: Send,
      href: firstExam
        ? STUDIO_ROUTES.studioNewSessionFor(firstExam.exam.id, firstClass?.id)
        : STUDIO_ROUTES.studioAssessmentFromText,
      done: exams.some((exam) => exam.rounds.length > 0),
    },
    {
      key: "video",
      icon: Clapperboard,
      href: STUDIO_ROUTES.studioNewVideoLesson,
      done: preview.model.videoLessons.some((lesson) => lesson.ownerId === preview.userId),
    },
  ];
}

export function isTeacherGuideOpen(preview: InstructorContextValue): boolean {
  return (
    !isStartGuideHidden(preview.model, START_GUIDE_ROLES.TEACHER, preview.userId) &&
    teacherStartSteps(preview).some((step) => !step.done)
  );
}

export function TeacherStartGuide({ preview }: { preview: InstructorContextValue }) {
  const t = useTranslations("teaching.home.start");
  const steps = teacherStartSteps(preview).map((step) => ({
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
      onHide={() => preview.hideStartGuide(START_GUIDE_ROLES.TEACHER)}
      tourLink={<TourLink role={START_GUIDE_ROLES.TEACHER} />}
    />
  );
}
