"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { GUIDE_KEYS, GUIDE_ROLES, GUIDE_STATES } from "@/entities/guides/guides.constants";
import { useGuide } from "@/entities/guides/guides.queries";
import type { LearnerHome } from "@/entities/learning/home/home.types";
import { useStudentStartProgress } from "@/features/learning/hooks/useStudentStartProgress";
import { startGuideView, type StartGuideView } from "@/features/learning/shared/onboarding/startGuideView";
import { studentSteps, type StudentStep } from "./studentStartGuide.steps";

export type StudentGuide = StartGuideView<StudentStep>;

/** The getting-started card, ticked off as the student goes. */
export function useStudentStartGuide(home: LearnerHome): StudentGuide {
  const guide = useGuide(GUIDE_ROLES.STUDENT, GUIDE_KEYS.START);
  const progress = useStudentStartProgress(home, guide.isReady && guide.state !== GUIDE_STATES.OFF);
  const { closed } = useAreaSwitches();
  return startGuideView(guide, progress && studentSteps(progress, closed));
}
