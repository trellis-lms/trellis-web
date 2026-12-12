import Image from "next/image";
import { ArrowRight, BarChart3, BookOpen, PenLine, Sparkles } from "@/ui/icons/lucide";
import type { LucideIcon } from "lucide-react";
import { IN_VIEW_POP, InView } from "@/ui/motion/InView";
import { useTranslations } from "next-intl";
import { MARKETING_FEATURES } from "@/entities/marketing/marketing.fixtures";
import type { MarketingFeature } from "@/entities/marketing/marketing.types";
import { Link } from "@/i18n/navigation";
import { MARKETING_ROUTES } from "@/shared/constants/routes/marketing.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";
import { Section } from "@/ui/layout/Section";
import { TintCardContent, tintCardVariants, type TintCardPropsDefaults } from "@/ui/card/TintCard";

type FeatureLook = {
  image: string;
  variant: TintCardPropsDefaults["variant"];
  href: string;
  icon: LucideIcon;
  /** Delays the entrance by position, so the row arrives left to right. */
  delay: string;
};

/** Each feature: its photograph, its colour, and the screen it leads to. */
const FEATURE_LOOKS: Record<MarketingFeature["key"], FeatureLook> = {
  structured: {
    image: "/images/home-features/structured-learning.jpg",
    variant: "amber",
    href: MARKETING_ROUTES.courses,
    icon: BookOpen,
    delay: "stagger-1",
  },
  aiPractice: {
    image: "/images/home-features/ai-practice.jpg",
    variant: "mint",
    href: LEARNING_ROUTES.learn,
    icon: Sparkles,
    delay: "stagger-2",
  },
  progress: {
    image: "/images/home-features/progress.jpg",
    variant: "rose",
    href: LEARNING_ROUTES.learnProgress,
    icon: BarChart3,
    delay: "stagger-3",
  },
  teach: {
    image: "/images/home-features/teach-create.jpg",
    variant: "sky",
    href: MARKETING_ROUTES.educators,
    icon: PenLine,
    delay: "stagger-4",
  },
};

/** A four-up row at desktop, two-up at tablet, full width on a phone. */
const IMAGE_SIZES = "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw";
const ARROW_CLASSES = "transition-transform duration-normal ease-emphasized group-hover:translate-x-1";

/** The product's four promises as photo cards on pastel blocks. */
export function FeatureCards() {
  const t = useTranslations("home.features");
  return (
    <Section title={t("title")} description={t("subtitle")}>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {MARKETING_FEATURES.map((feature) => {
          const look = FEATURE_LOOKS[feature.key];
          return (
            <li key={feature.key}>
              {/* One observer per card: the stacked phone column is too tall to be watched as one. */}
              <InView className="h-full">
                <div className={cn("h-full", IN_VIEW_POP, look.delay)}>
                  <Link
                    href={look.href}
                    className={cn(tintCardVariants({ variant: look.variant, isInteractive: true }))}
                  >
                    <TintCardContent
                      media={
                        <div className="relative aspect-4/3 overflow-hidden">
                          <Image
                            src={look.image}
                            alt=""
                            fill
                            sizes={IMAGE_SIZES}
                            className="object-cover transition-transform duration-slow ease-standard group-hover:scale-110"
                          />
                          <span
                            aria-hidden
                            className="absolute right-3 bottom-3 grid size-12 animate-float place-items-center rounded-full border border-border bg-surface text-fg-brand"
                          >
                            <Icon icon={look.icon} size="md" />
                          </span>
                        </div>
                      }
                      title={t(`${feature.key}Title`)}
                      body={t(`${feature.key}Body`)}
                      action={
                        <span className="flex items-center gap-2">
                          {t("explore")}
                          <Icon icon={ArrowRight} size="sm" className={ARROW_CLASSES} />
                        </span>
                      }
                    />
                  </Link>
                </div>
              </InView>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
