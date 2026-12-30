import { RELEASE_FEATURES } from "@/shared/lib/releaseFeatures";
import { HomeHero } from "../sections/HomeHero";
import { HomeClosing } from "../sections/HomeClosing";
import { IntroVideos } from "../sections/IntroVideos";
import { LearningJourney } from "../sections/LearningJourney";
import { EducatorsBand } from "../sections/EducatorsBand";
import { LearningLoop } from "../sections/LearningLoop";
import { PhoneLead, PhoneTeachersSlot } from "../sections/PhoneLead";
import { VideoShowcase } from "../sections/VideoShowcase";

/**
 * Two orders of one page, chosen by width alone so the server's HTML is right before any script.
 *
 * From `md`: hero (surface) → learning journey (canvas) → video study (surface, only while its flag
 * is on) → the learning loop drawing (canvas after the showcase, surface without it) → a word for
 * teachers (the other tone) → the introduction films → closing banner.
 *
 * On a phone: the film stage → heading and link field → four ways to study one line → the
 * introduction films → for teachers.
 */
export function HomePage() {
  return (
    <div data-home-page>
      <div className="md:hidden">
        <PhoneLead />
      </div>
      <div className="max-md:hidden">
        <HomeHero />
        {RELEASE_FEATURES.learning && <LearningJourney />}
        <VideoShowcase />
        <LearningLoop />
        {RELEASE_FEATURES.studio && <EducatorsBand />}
      </div>
      {/*
       * The introduction films, once, for both widths. Far down on purpose: what is open is only known
       * once the server answers, and it must not move the page.
       */}
      <IntroVideos position={RELEASE_FEATURES.studio ? "first" : "second"} />
      <div className="md:hidden">
        <PhoneTeachersSlot />
      </div>
      <div className="max-md:hidden">
        <HomeClosing />
      </div>
    </div>
  );
}
