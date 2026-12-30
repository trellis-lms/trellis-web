import { RELEASE_FEATURES } from "@/shared/lib/releaseFeatures";
import { HomeHero } from "../sections/HomeHero";
import { HomeClosing } from "../sections/HomeClosing";
import { IntroVideos } from "../sections/IntroVideos";
import { LearningJourney } from "../sections/LearningJourney";
import { EducatorsBand } from "../sections/EducatorsBand";
import { LearningLoop } from "../sections/LearningLoop";
import { VideoShowcase } from "../sections/VideoShowcase";

/**
 * Hero (surface) → learning journey (canvas) → video study (surface, only while its flag is on) →
 * the learning loop drawing (canvas after the showcase, surface without it) → a word for teachers
 * (the other tone) → the introduction films (the tone their neighbour leaves) → closing banner.
 */
export function HomePage() {
  return (
    <div>
      <HomeHero />
      {RELEASE_FEATURES.learning && <LearningJourney />}
      <VideoShowcase />
      <LearningLoop />
      {RELEASE_FEATURES.studio && <EducatorsBand />}
      {/* Far down on purpose: what is open is only known once the server answers, and it must not move the page. */}
      <IntroVideos position={RELEASE_FEATURES.studio ? "first" : "second"} />
      <HomeClosing />
    </div>
  );
}
