import type { StartStep } from "@/features/learning/shared/onboarding/StartGuide";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { AREA_SWITCHES, type AreaSwitch } from "@/shared/lib/featureFlags";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Clapperboard, PenLine, Send, UserPlus, Users } from "@/ui/icons/lucide";

export type TeacherStep = Omit<StartStep, "key" | "title" | "description" | "action"> & {
  key: "class" | "invite" | "exam" | "assign" | "video";
};

export type TeacherProgress = {
  hasClass: boolean;
  hasStudent: boolean;
  hasExam: boolean;
  hasRound: boolean;
  hasLesson: boolean;
  /** Where the invite and assign steps lead, once there is something to lead to. */
  classId: string | undefined;
  examId: string | undefined;
};

/** The five things that turn an empty teaching space into a working one. */
export function teacherSteps(progress: TeacherProgress, closed: ReadonlySet<AreaSwitch>): TeacherStep[] {
  const { classId, examId } = progress;
  const steps: TeacherStep[] = [
    { key: "class", icon: Users, href: STUDIO_ROUTES.studioNewCohort, done: progress.hasClass },
    {
      key: "invite",
      icon: UserPlus,
      href: classId ? STUDIO_ROUTES.studioCohort(classId) : STUDIO_ROUTES.studioCohorts,
      done: progress.hasStudent,
    },
    { key: "exam", icon: PenLine, href: STUDIO_ROUTES.studioAssessmentFromText, done: progress.hasExam },
    {
      key: "assign",
      icon: Send,
      href: examId
        ? STUDIO_ROUTES.studioNewSessionFor(examId, classId)
        : STUDIO_ROUTES.studioAssessmentFromText,
      done: progress.hasRound,
    },
    { key: "video", icon: Clapperboard, href: STUDIO_ROUTES.studioNewVideoLesson, done: progress.hasLesson },
  ];
  return steps.filter(
    (step) =>
      isRouteOpen(step.href, closed) &&
      // Its page belongs to exams, but what it asks for is giving the exam to a class.
      !(step.key === "assign" && closed.has(AREA_SWITCHES.CLASSES)),
  );
}
