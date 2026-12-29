import { useTranslations } from "next-intl";
import { ArrowRight, ClipboardCheck, Clapperboard, Users } from "@/ui/icons/lucide";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { InView, IN_VIEW_RISE } from "@/ui/motion/InView";
import { AfterShowcaseBand } from "../components/AfterShowcaseBand";
import { TeacherOnlyGate } from "../components/TeacherOnlyGate";
import { Container } from "@/ui/layout/Container";
import { cn } from "@/ui/lib/cn";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Heading, Text } from "@astryxdesign/core/Text";

const EDUCATOR_POINTS = [
  { key: "assign", icon: Clapperboard, delay: "stagger-2" },
  { key: "exams", icon: ClipboardCheck, delay: "stagger-3" },
  { key: "classes", icon: Users, delay: "stagger-4" },
] as const;

const ARROW_CLASSES = "transition-transform duration-normal ease-emphasized group-hover:translate-x-0.5";

/** A short word for teachers: the same tools, handed to a class. Learners stay the page's main reader. */
export function EducatorsBand() {
  const t = useTranslations("home.educators");
  return (
    <AfterShowcaseBand position="second">
      <Container className="py-10 md:py-14">
        <InView>
          <article className="grid gap-8 rounded-dialog border border-border bg-surface-warm p-6 md:p-10 lg:grid-cols-5 lg:items-center">
            <header className={cn("flex flex-col gap-3 lg:col-span-2", IN_VIEW_RISE, "stagger-1")}>
              <Text type="label" color="accent">
                {t("eyebrow")}
              </Text>
              <Heading level={2} type="display-3" weight="semibold" textWrap="balance" className="text-fg">
                {t("title")}
              </Heading>
              <Text as="p" type="body" color="secondary" className="leading-relaxed">
                {t("description")}
              </Text>
              <TeacherOnlyGate>
                <span className="mt-2">
                  <Button
                    variant="secondary"
                    className="group rounded-full"
                    href={STUDIO_ROUTES.studioHome}
                    label={t("cta")}
                    endContent={<Icon icon={ArrowRight} size="sm" className={ARROW_CLASSES} />}
                  />
                </span>
              </TeacherOnlyGate>
            </header>
            <ul className="grid gap-3 sm:grid-cols-3 lg:col-span-3">
              {EDUCATOR_POINTS.map(({ key, icon, delay }) => (
                <li
                  key={key}
                  className={cn(
                    "flex flex-col gap-3 rounded-dialog border border-border bg-surface p-4",
                    IN_VIEW_RISE,
                    delay,
                  )}
                >
                  <span className="grid size-9 place-items-center rounded-control bg-brand/10 text-fg-brand">
                    <Icon icon={icon} size="sm" />
                  </span>
                  <Text type="body" weight="semibold" className="text-fg">
                    {t(`points.${key}.title`)}
                  </Text>
                  <Text as="p" type="supporting" color="secondary" className="leading-relaxed">
                    {t(`points.${key}.body`)}
                  </Text>
                </li>
              ))}
            </ul>
          </article>
        </InView>
      </Container>
    </AfterShowcaseBand>
  );
}
