import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { LucideIcon } from "lucide-react";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { Card } from "@/ui/card/Card";
import {
  BarChart3,
  Bookmark,
  BookX,
  ChevronDown,
  ClipboardCheck,
  Languages,
  Mail,
  PenLine,
  PlayCircle,
  RotateCcw,
  Users,
} from "@/ui/icons/lucide";
import { CallToAction } from "@/ui/layout/CallToAction";
import { Container } from "@/ui/layout/Container";
import { cn } from "@/ui/lib/cn";
import { IconTile } from "@/ui/primitives/IconTile";
import type { SiteContact } from "../about.contact";
import { DATA_SOURCE_LINKS, MAKER } from "../about.constants";
import {
  AssignMock,
  ClassMock,
  DictationMock,
  MistakesMock,
  WordMock,
} from "../components/AboutIllustrations";

const LINK_CLASSES = "font-medium text-fg-brand underline decoration-1 underline-offset-4 hover:decoration-2";
const BODY_CLASSES = "text-base leading-relaxed text-pretty";

const LETTER_PARAGRAPHS = ["how", "teachers", "now"] as const;

const STEPS = [
  { key: "watch", icon: PlayCircle },
  { key: "listen", icon: PenLine },
  { key: "save", icon: Bookmark },
  { key: "review", icon: RotateCcw },
] as const;

const LEARNER_POINTS = [
  { key: "tap", icon: Languages },
  { key: "dictation", icon: PenLine },
  { key: "mistakes", icon: BookX },
] as const;

const TEACHER_POINTS = [
  { key: "create", icon: ClipboardCheck },
  { key: "assign", icon: Users },
  { key: "follow", icon: BarChart3 },
] as const;

const FAQ_ITEMS = ["product", "languages", "content", "sources"] as const;
type FaqItem = (typeof FAQ_ITEMS)[number];

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={LINK_CLASSES}>
      {children}
    </a>
  );
}

/** The tags of `sources.wiktionary`. */
const SOURCE_LINKS = {
  wiktionary: (chunks: ReactNode) => (
    <ExternalLink href={DATA_SOURCE_LINKS.wiktionary}>{chunks}</ExternalLink>
  ),
  license: (chunks: ReactNode) => (
    <span className="whitespace-nowrap">
      <ExternalLink href={DATA_SOURCE_LINKS.license}>{chunks}</ExternalLink>
    </span>
  ),
};

/** The tags of `mission`: the words it stresses. */
const MISSION_TAGS = {
  b: (chunks: ReactNode) => <strong className="font-semibold text-fg">{chunks}</strong>,
};

/** The small label over a heading, the same pill `PageHero` opens with. */
function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-control border border-border bg-surface px-3 py-1 text-xs font-semibold text-fg-brand",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-brand" />
      {children}
    </p>
  );
}

/** The tinted panel an illustration sits on, named by a small label at its top. */
const PANEL_TONES = {
  sky: "bg-info-subtle",
  amber: "bg-tint-amber",
  mint: "bg-tint-mint",
  rose: "bg-tint-rose",
} as const;
type PanelTone = keyof typeof PANEL_TONES;
const TONE = { SKY: "sky", AMBER: "amber", MINT: "mint", ROSE: "rose" } as const satisfies Record<
  string,
  PanelTone
>;

function Panel({
  tone,
  label,
  icon,
  children,
  className,
}: {
  tone: PanelTone;
  label: string;
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col gap-5 rounded-dialog p-5 text-left md:p-6", PANEL_TONES[tone], className)}
    >
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-fg shadow-float">
        <Icon icon={icon} size="sm" className="text-fg-brand" />
        {label}
      </span>
      <div className="flex flex-1 flex-col justify-center gap-4">{children}</div>
    </div>
  );
}

/** Statement, three drawings of the app, what Trellis is for, and the four steps a learner takes. */
function Hero() {
  const t = useTranslations("marketing.about");
  const mission = t.rich("mission", MISSION_TAGS);
  return (
    <section className="overflow-hidden bg-surface">
      <Container className="pt-16 pb-16 text-center lg:pt-24 lg:pb-20">
        <Eyebrow className="animate-rise">{t("meta.title")}</Eyebrow>
        <h1 className="mx-auto mt-5 max-w-3xl animate-rise pb-1 text-4xl leading-[1.1] font-bold tracking-tighter text-balance text-fg stagger-1 md:text-5xl lg:text-6xl">
          {t("hero.title")}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl animate-rise text-lg leading-relaxed text-pretty text-fg-muted stagger-2">
          {t("hero.subtitle")}
        </p>

        <div className="mx-auto mt-14 grid max-w-5xl animate-rise items-end gap-4 stagger-3 md:grid-cols-3 md:gap-6">
          <Panel tone={TONE.SKY} icon={Languages} label={t("hero.chips.word")}>
            <WordMock />
          </Panel>
          <Panel
            tone={TONE.AMBER}
            icon={PenLine}
            label={t("steps.listen.title")}
            className="md:min-h-[24rem] md:-translate-y-6"
          >
            <DictationMock />
          </Panel>
          <Panel tone={TONE.MINT} icon={Users} label={t("hero.chips.class")}>
            <ClassMock />
          </Panel>
        </div>

        <p className="mx-auto mt-14 max-w-3xl reveal text-xl leading-relaxed text-balance text-fg-muted md:text-2xl">
          {mission}
        </p>

        <ol className="mx-auto mt-12 grid max-w-5xl reveal grid-cols-2 overflow-hidden rounded-dialog border border-border bg-surface shadow-raised md:grid-cols-4">
          {STEPS.map(({ key, icon }, index) => (
            <li
              key={key}
              className={cn(
                "flex flex-col items-center gap-2 px-4 py-6",
                index % 2 === 1 ? "border-l border-border" : null,
                index >= 2 ? "border-t border-border md:border-t-0" : null,
                index === 2 ? "md:border-l" : null,
              )}
            >
              <IconTile icon={icon} />
              <span className="text-base font-semibold text-fg">{t(`steps.${key}.title`)}</span>
              <span className="text-sm text-fg-muted">{t(`steps.${key}.body`)}</span>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

type FeatureCopy = {
  badge: string;
  title: string;
  body: string;
  points: { key: string; icon: LucideIcon; text: string }[];
};

const BAND_TONES = { CANVAS: "canvas", SURFACE: "surface" } as const;
type BandTone = (typeof BAND_TONES)[keyof typeof BAND_TONES];

/** Text with its points on one side, a drawing of the app on the other. */
function Feature({
  copy,
  illustration,
  tone,
  reversed = false,
}: {
  copy: FeatureCopy;
  illustration: ReactNode;
  tone: BandTone;
  reversed?: boolean;
}) {
  return (
    <section className={tone === BAND_TONES.CANVAS ? "border-y border-border bg-canvas" : "bg-surface"}>
      <Container className="grid items-center gap-10 py-16 md:grid-cols-2 lg:gap-16 lg:py-24">
        <div className={cn("reveal", reversed ? "md:order-2" : null)}>
          <Eyebrow>{copy.badge}</Eyebrow>
          <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-balance text-fg md:text-4xl">
            {copy.title}
          </h2>
          <p className={`mt-4 ${BODY_CLASSES} text-fg-muted`}>{copy.body}</p>
          <ul className="mt-8 flex flex-col gap-5">
            {copy.points.map(({ key, icon, text }) => (
              <li key={key} className="flex items-start gap-3">
                <IconTile icon={icon} />
                <span className={`${BODY_CLASSES} pt-1.5 text-fg`}>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={cn("reveal", reversed ? "md:order-1" : null)}>{illustration}</div>
      </Container>
    </section>
  );
}

/** The maker's note, signed, as a single card. */
function Letter() {
  const t = useTranslations("marketing.about");
  const initials = MAKER.name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("");
  return (
    <section className="border-y border-border bg-canvas">
      <Container className="py-16 lg:py-24">
        <Card as="figure" size="lg" className="mx-auto flex max-w-3xl reveal flex-col gap-6 shadow-raised">
          <figcaption className="flex items-center gap-4">
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-base font-semibold text-on-brand"
            >
              {initials}
            </span>
            <span className="flex flex-col text-left">
              <span className="font-semibold text-fg">{MAKER.name}</span>
              <span className="text-sm text-fg-muted">{t("letterTitle")}</span>
            </span>
          </figcaption>
          <blockquote className="flex flex-col gap-4">
            {LETTER_PARAGRAPHS.map((key) => (
              <p key={key} className="text-lg leading-relaxed text-pretty text-fg">
                {t(`letter.${key}`)}
              </p>
            ))}
          </blockquote>
        </Card>
      </Container>
    </section>
  );
}

/** What a visitor asks first; the first answer is open so the list reads as answers, not a menu. */
function Faq() {
  const t = useTranslations("marketing.about");
  const question = (key: FaqItem) => (key === "languages" ? t("faq.languages.title") : t(`${key}.title`));
  const answer = (key: FaqItem) => {
    if (key === "sources") return t.rich("sources.wiktionary", SOURCE_LINKS);
    if (key === "languages") return t("faq.languages.body");
    return t(`${key}.body`);
  };
  return (
    <section className="bg-surface">
      <Container className="py-16 lg:py-24">
        <div className="reveal text-center">
          <Eyebrow>{t("faq.badge")}</Eyebrow>
          <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-fg md:text-4xl">
            {t("faq.title")}
          </h2>
          <p className={`mt-3 ${BODY_CLASSES} text-fg-muted`}>{t("faq.subtitle")}</p>
        </div>
        <div className="mx-auto mt-10 flex max-w-3xl flex-col gap-3">
          {FAQ_ITEMS.map((key, index) => (
            <details
              key={key}
              open={index === 0}
              className="group reveal rounded-card border border-border bg-surface open:border-transparent open:bg-info-subtle"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-fg [&::-webkit-details-marker]:hidden">
                {question(key)}
                <Icon
                  icon={ChevronDown}
                  size="sm"
                  className="shrink-0 text-fg-muted transition-transform duration-normal group-open:rotate-180"
                />
              </summary>
              <p className={`px-5 pb-5 ${BODY_CLASSES} text-fg-muted`}>{answer(key)}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

function ContactActions({ contact }: { contact?: SiteContact }) {
  const t = useTranslations("marketing.about");
  if (!contact) {
    return <Button size="lg" variant="secondary" href={SITE_ROUTES.home} label={t("seeProduct")} />;
  }
  return (
    <>
      {contact.email ? (
        <Button
          size="lg"
          variant="secondary"
          href={`mailto:${contact.email}`}
          icon={<Icon icon={Mail} size="sm" />}
          label={t("contact.sendEmail")}
        />
      ) : null}
      {contact.url ? (
        <Button size="lg" variant="secondary" href={contact.url} label={t("contact.contactPage")} />
      ) : null}
    </>
  );
}

/**
 * What Trellis is, told the way a product's about page is: a statement with photos and the steps,
 * what it does for learners and for teachers, a note from its maker, common questions and how to
 * get in touch. Bands alternate white and canvas, starting and ending white like the header and
 * footer around them.
 */
export function AboutPage({ contact }: { contact?: SiteContact }) {
  const t = useTranslations("marketing.about");
  const learners: FeatureCopy = {
    badge: t("learners.badge"),
    title: t("learners.title"),
    body: t("learners.body"),
    points: LEARNER_POINTS.map(({ key, icon }) => ({ key, icon, text: t(`learners.points.${key}`) })),
  };
  const teachers: FeatureCopy = {
    badge: t("teachers.badge"),
    title: t("teachers.title"),
    body: t("teachers.body"),
    points: TEACHER_POINTS.map(({ key, icon }) => ({ key, icon, text: t(`teachers.points.${key}`) })),
  };
  return (
    <div>
      <Hero />
      <Feature
        copy={learners}
        tone={BAND_TONES.CANVAS}
        illustration={
          <Panel tone={TONE.ROSE} icon={BookX} label={t("hero.chips.mistakes")}>
            <WordMock className="md:mr-10" />
            <MistakesMock className="md:ml-10" />
          </Panel>
        }
      />
      <Feature
        copy={teachers}
        tone={BAND_TONES.SURFACE}
        reversed
        illustration={
          <Panel tone={TONE.SKY} icon={ClipboardCheck} label={t("teachers.badge")}>
            <AssignMock className="md:mr-12" />
            <ClassMock className="md:ml-12" />
          </Panel>
        }
      />
      <Letter />
      <Faq />
      <CallToAction
        className="bg-surface pt-0"
        title={t("contactCta.title")}
        description={t("contactCta.body")}
        actions={<ContactActions contact={contact} />}
      />
    </div>
  );
}
