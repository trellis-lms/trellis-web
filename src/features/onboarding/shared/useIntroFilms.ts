"use client";

import { useAreaSwitches, useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { GUIDE_ROLES } from "@/entities/guides/guides.constants";
import { INTRO_FILMS, type IntroFilm } from "@/shared/constants/introVideo.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { TOUR_CHAINS } from "./onboarding.constants";
import { isOnboardingReleased, openTourChain } from "./onboarding.role";

/**
 * The films this deployment may show: none that walks through a screen it does not have. Learning from a
 * video needs video study open; the class and exam film needs every step of the teacher's chain; the
 * review film needs a student's own sets and the mistakes notebook.
 */
export function useIntroFilms(): readonly IntroFilm[] {
  const { closed } = useAreaSwitches();
  const canStudyVideos = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  const canPractise = useIsRouteOpen(LEARNING_ROUTES.practice);
  const canSeeMistakes = useIsRouteOpen(LEARNING_ROUTES.mistakes);
  const canTeach =
    isOnboardingReleased(GUIDE_ROLES.TEACHER) &&
    openTourChain(GUIDE_ROLES.TEACHER, closed).length === TOUR_CHAINS[GUIDE_ROLES.TEACHER].length;
  return [
    ...(canStudyVideos ? [INTRO_FILMS.LEARNING] : []),
    ...(canTeach ? [INTRO_FILMS.TEACHER] : []),
    ...(canPractise && canSeeMistakes ? [INTRO_FILMS.REVIEW] : []),
  ];
}
