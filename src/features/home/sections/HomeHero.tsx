import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { Fragment } from "react";
import { ArrowRight, Globe, Languages, MonitorSmartphone } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { useTranslations } from "next-intl";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Container } from "@/ui/layout/Container";
import { Icon } from "@astryxdesign/core/Icon";
import { VideoFirstButton } from "../components/VideoFirstButton";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { HeroVisual } from "./HeroVisual";

const ARROW_CLASSES = "transition-transform duration-normal ease-emphasized group-hover:translate-x-0.5";

/** A quiet, centered hero framed by small learning icons; video study is the way in. */
export function HomeHero() {
  const t = useTranslations("home.hero");
  return (
    <section className="bg-surface">
      <Container className="py-4 sm:py-6 lg:py-8">
        <article className="relative isolate overflow-hidden rounded-dialog border border-border bg-surface-warm px-5 py-14 text-center md:px-10 md:py-16 xl:py-20">
          <HeroVisual />
          <VStack gap={0} hAlign="center" className="relative z-dropdown mx-auto max-w-3xl">
            <Text type="label" color="accent" className="animate-rise">
              {t("badge")}
            </Text>
            <Heading level={1} type="display-1" weight="bold" textWrap="balance" className="mt-3 text-fg">
              <RisingWords text={t("title")} />
            </Heading>
            <Text
              as="p"
              type="body"
              size="lg"
              color="secondary"
              className="mt-5 max-w-2xl animate-rise leading-relaxed stagger-2"
            >
              {t("subtitle")}
            </Text>
            <HStack gap={3} wrap="wrap" hAlign="center" className="mt-8 animate-rise stagger-3">
              <VideoFirstButton
                variant="primary"
                size="lg"
                className="group rounded-full bg-fg text-canvas hover:bg-fg-muted"
                endContent={<Icon icon={ArrowRight} size="sm" className={ARROW_CLASSES} />}
                video={{ href: VIDEO_STUDY_ROUTES.library, label: t("ctaVideo") }}
                fallback={{
                  href: isReleaseRouteAvailable(LEARNING_ROUTES.learn)
                    ? LEARNING_ROUTES.learn
                    : AUTH_ROUTES.login,
                  label: t("ctaLearn"),
                }}
              />
              <VideoFirstButton
                variant="secondary"
                size="lg"
                className="rounded-full"
                video={{
                  href: isReleaseRouteAvailable(LEARNING_ROUTES.learn)
                    ? LEARNING_ROUTES.learn
                    : AUTH_ROUTES.login,
                  label: t("ctaLearn"),
                }}
                fallback={{ href: AUTH_ROUTES.register, label: t("ctaRegister") }}
              />
            </HStack>
            <HeroPoints />
          </VStack>
        </article>
      </Container>
    </section>
  );
}

/** One class per position: Tailwind only generates class names it can read in the source. */
const WORD_DELAYS = [
  "stagger-1",
  "stagger-2",
  "stagger-3",
  "stagger-4",
  "stagger-5",
  "stagger-6",
  "stagger-7",
  "stagger-8",
  "stagger-9",
  "stagger-10",
  "stagger-11",
  "stagger-12",
];

/** The headline arrives word by word. Text without spaces, as in Chinese, arrives as one piece. */
function RisingWords({ text }: { text: string }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={`${index}-${word}`}>
      <span className={cn("inline-block animate-pop-in", WORD_DELAYS[index] ?? WORD_DELAYS.at(-1))}>
        {word}
      </span>{" "}
    </Fragment>
  ));
}

/** Study languages a video can be in; "unknown" is not one a visitor can choose. */
const STUDY_LANGUAGE_COUNT = Object.values(CONTENT_LANGUAGES).filter(
  (language) => language !== CONTENT_LANGUAGES.UNKNOWN,
).length;

/** What a visitor gets, said plainly: no catalogue figures, nothing to count up. */
const HERO_POINTS = [
  { key: "languages", icon: Globe },
  { key: "bilingual", icon: Languages },
  { key: "noInstall", icon: MonitorSmartphone },
] as const;

function HeroPoints() {
  const t = useTranslations("home.hero.points");
  return (
    <ul className="mt-10 flex w-full max-w-3xl animate-rise flex-wrap justify-center gap-x-6 gap-y-3 border-t border-border pt-6 stagger-4">
      {HERO_POINTS.map(({ key, icon }) => (
        <li key={key} className="flex items-center gap-2 text-sm font-medium text-fg-muted">
          <span className="grid size-7 place-items-center rounded-full bg-canvas text-fg-brand">
            <Icon icon={icon} size="sm" />
          </span>
          {t(key, { count: STUDY_LANGUAGE_COUNT })}
        </li>
      ))}
    </ul>
  );
}
