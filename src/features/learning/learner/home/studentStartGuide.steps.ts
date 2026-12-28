import type { StartStep } from "@/features/learning/shared/onboarding/StartGuide";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import type { AreaSwitch } from "@/shared/lib/featureFlags";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { BookOpenCheck, Clapperboard, NotebookPen, UserPlus } from "@/ui/icons/lucide";

export type StudentStep = Omit<StartStep, "key" | "title" | "description" | "action"> & {
  key: "join" | "video" | "words" | "practice";
};

export type StudentProgress = {
  hasClass: boolean;
  hasVideo: boolean;
  hasWords: boolean;
  hasPracticeSet: boolean;
};

/** A student can learn alone from day one, so only the first step needs a teacher's code. */
export function studentSteps(progress: StudentProgress, closed: ReadonlySet<AreaSwitch>): StudentStep[] {
  const steps: StudentStep[] = [
    { key: "join", icon: UserPlus, href: LEARNING_ROUTES.myClasses, done: progress.hasClass },
    { key: "video", icon: Clapperboard, href: VIDEO_STUDY_ROUTES.library, done: progress.hasVideo },
    { key: "words", icon: BookOpenCheck, href: LEARNING_ROUTES.review, done: progress.hasWords },
    {
      key: "practice",
      icon: NotebookPen,
      href: LEARNING_ROUTES.practiceNew,
      done: progress.hasPracticeSet,
    },
  ];
  return steps.filter((step) => isRouteOpen(step.href, closed));
}
