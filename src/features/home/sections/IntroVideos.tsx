"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { IntroVideo } from "@/features/onboarding/shared/IntroVideo";
import { useIntroFilms } from "@/features/onboarding/shared/useIntroFilms";
import { INTRO_FILMS } from "@/shared/constants/introVideo.constants";
import { Container } from "@/ui/layout/Container";
import { AfterShowcaseBand, type AfterShowcasePosition } from "../components/AfterShowcaseBand";

/**
 * Learning from a video first and large, then the teacher's film and the student's review film. Any home layout can
 * mount it as it is: it reads what may be shown itself and renders nothing until a film may. `position`
 * only picks the background tone between the bands around it.
 */
export function IntroVideos({ position = "first" }: { position?: AfterShowcasePosition }) {
  const t = useTranslations("onboarding.video");
  const films = useIntroFilms();
  const titleId = useId();
  if (films.length === 0) return null;
  return (
    <AfterShowcaseBand position={position} labelledBy={titleId}>
      <Container className="py-14 lg:py-20">
        <h2
          id={titleId}
          className="mb-8 text-center text-3xl font-semibold tracking-tight text-fg md:text-4xl"
        >
          {t("label")}
        </h2>
        <div className="flex flex-col gap-10">
          {films.map((film) => (
            <div key={film} className="min-w-0">
              <h3 className="mb-3 text-center text-lg font-semibold text-fg">{t(`${film}.name`)}</h3>
              <IntroVideo film={film} className={film === INTRO_FILMS.LEARNING ? "max-w-4xl" : "max-w-2xl"} />
            </div>
          ))}
        </div>
      </Container>
    </AfterShowcaseBand>
  );
}
