import { ArrowRight } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MARKETING_ROUTES } from "@/shared/constants/routes/marketing.routes";
import { Icon } from "@astryxdesign/core/Icon";
import { FeaturedSection } from "../components/FeaturedSection";
import { HomeHero } from "../sections/HomeHero";
import { HomeClosing } from "../sections/HomeClosing";
import { FeatureCards } from "../sections/FeatureCards";
import { CourseShelf } from "../sections/CourseShelf";
import { VideoShowcase } from "../sections/VideoShowcase";

/** The arrow nudges forward when its button is hovered; the button carries `group`. */
const ARROW_CLASSES = "transition-transform duration-normal ease-emphasized group-hover:translate-x-0.5";

/**
 * Hero (tint) → feature cards (canvas) → video study (surface, only while its flag is on) → course
 * shelf (canvas after the showcase, surface without it) → closing banner.
 */
export function HomePage() {
  return (
    <main>
      <HomeHero />
      <FeatureCards />
      <VideoShowcase />
      <Featured />
      <HomeClosing />
    </main>
  );
}

function Featured() {
  const t = useTranslations("home.featured");
  return (
    <FeaturedSection
      title={t("title")}
      description={t("subtitle")}
      action={
        <Link
          href={MARKETING_ROUTES.courses}
          className="group flex items-center gap-1.5 text-sm font-semibold text-fg-brand hover:text-brand-hover"
        >
          {t("viewAll")}
          <Icon icon={ArrowRight} size="sm" className={ARROW_CLASSES} />
        </Link>
      }
    >
      <div className="reveal">
        <CourseShelf />
      </div>
    </FeaturedSection>
  );
}
