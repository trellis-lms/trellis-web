import { ArrowRight, Languages } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { cn } from "@/ui/lib/cn";
import { Section } from "@/ui/layout/Section";
import { IN_VIEW_RISE, InView } from "@/ui/motion/InView";
import { ShowcaseModeCards } from "../components/ShowcaseModeCards";
import { ShowcaseSceneProvider } from "@/features/video-study/shared/studyDemo.scene";
import { StudyScreenDemo } from "@/features/video-study/shared/StudyScreenDemo";
import { SHOWCASE_VIDEO } from "@/features/video-study/shared/studyDemo.constants";
import { VideoStudyGate } from "../components/VideoStudyGate";

const TITLE_ID = "home-video-showcase-title";
const ARROW_CLASSES = "transition-transform duration-normal ease-emphasized group-hover:translate-x-0.5";
/** A column that stacks taller than a phone screen only ever shows a sliver, so a sliver counts as seen. */
const SEEN_THRESHOLD = 0.15;

/**
 * Introduces video study: what it does on the left, a moving picture of the screen on the right.
 * The mock plays three scenes in turn and the card for the one on screen lights up. Absent while
 * the `videoStudy` flag is off, since its button would lead to a closed page.
 */
export function VideoShowcase() {
  const t = useTranslations("home.videoShowcase");
  return (
    <VideoStudyGate>
      {/* `overflow-x-clip` is a safety net for the drifting tiles at narrow widths; it adds no scroller. */}
      <Section variant="surface" aria-labelledby={TITLE_ID} className="overflow-x-clip">
        <InView threshold={SEEN_THRESHOLD}>
          <ShowcaseSceneProvider>
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className="min-w-0">
                <p className={cn("mb-2 text-sm font-semibold text-fg-brand", IN_VIEW_RISE)}>{t("eyebrow")}</p>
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
                <p className={cn("mt-4 text-base leading-relaxed text-fg-muted", IN_VIEW_RISE, "stagger-2")}>
                  {t("description")}
                </p>
                <div className="mt-8">
                  <ShowcaseModeCards />
                </div>
                <div className={cn("mt-8", IN_VIEW_RISE, "stagger-7")}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="primary"
                      size="lg"
                      className="group rounded-full bg-fg text-canvas hover:bg-fg-muted active:scale-98"
                      endContent={<Icon icon={ArrowRight} size="sm" className={ARROW_CLASSES} />}
                      href={VIDEO_STUDY_ROUTES.study(SHOWCASE_VIDEO.videoId)}
                      label={t("cta")}
                    />
                    <Button
                      variant="secondary"
                      size="lg"
                      className="rounded-full active:scale-98"
                      href={VIDEO_STUDY_ROUTES.library}
                      label={t("library")}
                    />
                  </div>
                  <p className="mt-4 flex items-start gap-2 text-sm text-fg-subtle">
                    <Icon icon={Languages} size="sm" className="mt-0.5 shrink-0" />
                    {t("languages")}
                  </p>
                </div>
              </div>
              <StudyScreenDemo />
            </div>
          </ShowcaseSceneProvider>
        </InView>
      </Section>
    </VideoStudyGate>
  );
}
