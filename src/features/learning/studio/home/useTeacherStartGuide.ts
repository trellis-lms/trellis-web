"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { GUIDE_KEYS, GUIDE_ROLES, GUIDE_STATES } from "@/entities/guides/guides.constants";
import { useGuide } from "@/entities/guides/guides.queries";
import type { TeacherHome } from "@/entities/learning/home/home.types";
import { useTeacherStartProgress } from "@/features/learning/hooks/useTeacherStartProgress";
import { startGuideView, type StartGuideView } from "@/features/learning/shared/onboarding/startGuideView";
import { teacherSteps, type TeacherStep } from "./teacherStartGuide.steps";

export type TeacherGuide = StartGuideView<TeacherStep>;

/** The getting-started card, ticked off as the teacher goes. */
export function useTeacherStartGuide(home: TeacherHome): TeacherGuide {
  const guide = useGuide(GUIDE_ROLES.TEACHER, GUIDE_KEYS.START);
  const progress = useTeacherStartProgress(home, guide.isReady && guide.state !== GUIDE_STATES.OFF);
  const { closed } = useAreaSwitches();
  return startGuideView(guide, progress && teacherSteps(progress, closed));
}
