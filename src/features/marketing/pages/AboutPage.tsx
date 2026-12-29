import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { Container } from "@/ui/layout/Container";
import { ABOUT_SHOT, MAKER } from "../about.constants";

const PARAGRAPHS = ["why", "how", "teachers", "now"] as const;
const LINK_CLASSES = "font-medium text-fg-brand underline decoration-1 underline-offset-4 hover:decoration-2";
/** On each paragraph, since the base styles give `p` a size of its own. */
const LETTER_CLASSES = "max-w-3xl text-lg leading-relaxed text-pretty text-fg md:text-xl md:leading-relaxed";
/** The content column's width: ten twelfths of the window on a desktop, all of it on a phone. */
const SHOT_SIZES = "(min-width: 1024px) 84vw, 100vw";

/** A letter from the person who makes the site: a name, a few paragraphs, and the thing itself. */
export function AboutPage() {
  const t = useTranslations("marketing.about");
  const locale = useLocale() as Locale;
  const isDemo = mockedDomains().has(MOCK_DOMAIN.AUTH);
  return (
    <article className="bg-surface">
      <Container className="py-14 md:py-24">
        <h1 className="text-5xl leading-none font-semibold tracking-tight text-balance text-fg md:text-7xl xl:text-8xl">
          {MAKER.name}
        </h1>
        <div className="mt-10 grid gap-8 border-t border-border pt-8 md:mt-16 md:grid-cols-3 md:gap-12">
          <div className="flex flex-col items-start gap-2 text-base text-fg-muted">
            <p>{t("role")}</p>
            <Link href={SITE_ROUTES.home} className={LINK_CLASSES}>
              {t("seeProduct")}
            </Link>
          </div>
          <div className="flex flex-col gap-6 md:col-span-2">
            {PARAGRAPHS.map((key) => (
              <p key={key} className={LETTER_CLASSES}>
                {t(`letter.${key}`)}
              </p>
            ))}
          </div>
        </div>
        {/* The screenshot shows sample data and screens a release does not have, so it is demo only. */}
        {isDemo ? (
          <figure className="mt-14 md:mt-20">
            <Image
              src={ABOUT_SHOT.SRC[locale]}
              width={ABOUT_SHOT.WIDTH}
              height={ABOUT_SHOT.HEIGHT}
              sizes={SHOT_SIZES}
              alt={t("shot.alt")}
              className="h-auto w-full border border-border"
            />
            <figcaption className="mt-3 text-sm text-fg-muted">{t("shot.caption")}</figcaption>
          </figure>
        ) : null}
      </Container>
    </article>
  );
}
