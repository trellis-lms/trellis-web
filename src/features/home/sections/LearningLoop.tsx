import { useTranslations } from "next-intl";
import { Container } from "@/ui/layout/Container";
import { cn } from "@/ui/lib/cn";
import { IN_VIEW_RISE, InView } from "@/ui/motion/InView";
import { AfterShowcaseBand } from "../components/AfterShowcaseBand";
import { LearningLoopWide } from "../components/learningLoop/LearningLoopWide";

const TITLE_ID = "home-learning-loop-title";
/** The drawing is tall on a phone, so a sliver in view is enough to start the belt. */
const SEEN_THRESHOLD = 0.1;

/**
 * The learning loop as one picture: a belt from watching a video to the learner's own progress, with
 * the teacher feeding it from the side and Trellis AI working in the middle. One drawing at every width: it scales to its container. Right after the video showcase, so it takes the tone the showcase leaves.
 */
export function LearningLoop() {
  const t = useTranslations("home.loop");
  return (
    <AfterShowcaseBand position="first" labelledBy={TITLE_ID}>
      <Container className="py-10 lg:py-20">
        <InView threshold={SEEN_THRESHOLD}>
          <header className="mx-auto mb-6 flex max-w-2xl flex-col items-center gap-3 text-center md:mb-10">
            <p className={cn("text-sm font-semibold text-fg-brand", IN_VIEW_RISE)}>{t("eyebrow")}</p>
            <h2
              id={TITLE_ID}
              className={cn(
                "text-3xl font-semibold tracking-tight text-balance text-fg md:text-4xl",
                IN_VIEW_RISE,
                "stagger-1",
              )}
            >
              {t("title")}
            </h2>
            <p className={cn("text-base leading-relaxed text-fg-muted", IN_VIEW_RISE, "stagger-2")}>
              {t("description")}
            </p>
          </header>
          <div className={cn(IN_VIEW_RISE, "stagger-3")}>
            <LearningLoopWide />
          </div>
        </InView>
      </Container>
    </AfterShowcaseBand>
  );
}
