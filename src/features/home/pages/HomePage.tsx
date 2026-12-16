import { HomeHero } from "../sections/HomeHero";
import { HomeClosing } from "../sections/HomeClosing";
import { LearningJourney } from "../sections/LearningJourney";
import { EducatorsBand } from "../sections/EducatorsBand";
import { VideoShowcase } from "../sections/VideoShowcase";

/**
 * Hero (surface) → learning journey (canvas) → video study (surface, only while its flag is on) →
 * a word for teachers (canvas after the showcase, surface without it) → closing banner.
 */
export function HomePage() {
  return (
    <main>
      <HomeHero />
      <LearningJourney />
      <VideoShowcase />
      <EducatorsBand />
      <HomeClosing />
    </main>
  );
}
