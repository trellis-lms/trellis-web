import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "@/ui/icons/lucide";
import { InView, IN_VIEW_RISE } from "@/ui/motion/InView";
import { Section } from "@/ui/layout/Section";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { ContentArt, ExamArt, PracticeArt, RewardArt } from "../components/JourneyArt";

type JourneyStep = {
  key: "content" | "practice" | "exam" | "reward";
  tint: string;
  art: ReactNode;
  delay: string;
  /** Exams and rewards have screens only in the demo today: say so instead of linking to them. */
  isComingSoon: boolean;
};

const JOURNEY_STEPS: readonly JourneyStep[] = [
  { key: "content", tint: "bg-info-subtle", art: <ContentArt />, delay: "stagger-1", isComingSoon: false },
  { key: "practice", tint: "bg-tint-amber", art: <PracticeArt />, delay: "stagger-2", isComingSoon: false },
  { key: "exam", tint: "bg-tint-mint", art: <ExamArt />, delay: "stagger-3", isComingSoon: true },
  { key: "reward", tint: "bg-tint-rose", art: <RewardArt />, delay: "stagger-4", isComingSoon: true },
];

/** Two digits read as a sequence ("01 → 04") rather than as a count. */
const STEP_NUMBER_DIGITS = 2;

/** How learning goes on Trellis: four steps, each card a small window onto the real screen. */
export function LearningJourney() {
  const t = useTranslations("home.journey");
  return (
    <Section variant="canvas" eyebrow={t("eyebrow")} title={t("title")} description={t("subtitle")}>
      <InView>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {JOURNEY_STEPS.map((step, index) => {
            const isLast = index === JOURNEY_STEPS.length - 1;
            return (
              <li key={step.key} className={cn("relative", IN_VIEW_RISE, step.delay)}>
                <article className="group flex h-full flex-col overflow-hidden rounded-dialog border border-border bg-surface transition-transform duration-normal ease-emphasized hover:-translate-y-1">
                  <div
                    aria-hidden
                    className={cn("relative grid h-64 place-items-center px-5 pt-11 pb-5", step.tint)}
                  >
                    <span className="absolute top-4 left-5 font-mono text-sm font-semibold text-fg-muted tabular-nums">
                      {String(index + 1).padStart(STEP_NUMBER_DIGITS, "0")}
                    </span>
                    <span className="w-full rounded-control border border-border bg-canvas transition-transform duration-normal ease-emphasized group-hover:scale-105">
                      {step.art}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <header className="flex flex-wrap items-center gap-2">
                      <Text as="h3" type="large" weight="semibold" className="text-fg">
                        {t(`steps.${step.key}.title`)}
                      </Text>
                      {step.isComingSoon ? (
                        <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-fg-muted">
                          {t("comingSoon")}
                        </span>
                      ) : null}
                    </header>
                    <Text as="p" type="supporting" color="secondary" className="leading-relaxed">
                      {t(`steps.${step.key}.body`)}
                    </Text>
                  </div>
                </article>
                {isLast ? null : (
                  <span
                    aria-hidden
                    className="absolute top-26 -right-4 z-dropdown hidden size-8 place-items-center rounded-full border border-border bg-canvas text-fg-muted lg:grid"
                  >
                    <Icon icon={ArrowRight} size="sm" />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </InView>
    </Section>
  );
}
