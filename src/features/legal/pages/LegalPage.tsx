import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ContactActions } from "@/features/marketing/shared/ContactActions";
import type { SiteContact } from "@/features/marketing/shared/site.contact";
import type { MessageKey } from "@/i18n/i18n.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { OPERATOR } from "@/shared/constants/operator.constants";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { DATE_STYLES, formatDate } from "@/shared/lib/format";
import { Card } from "@/ui/card/Card";
import { ChevronDown } from "@/ui/icons/lucide";
import { CallToAction } from "@/ui/layout/CallToAction";
import { Container } from "@/ui/layout/Container";
import { Eyebrow } from "@/ui/primitives/Eyebrow";
import { LEGAL_DOCUMENTS, LEGAL_VERSION_DATE, type LegalDocument } from "../shared/legal.constants";

const LINK_CLASSES =
  "font-medium break-words text-fg-brand underline decoration-1 underline-offset-4 hover:decoration-2";
const TEXT_CLASSES = "text-base leading-relaxed text-pretty text-fg";

type TocEntry = { id: string; title: ReactNode };

function TocList({ entries }: { entries: TocEntry[] }) {
  return (
    <ul className="flex flex-col">
      {entries.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className="block rounded-control px-3 py-2 text-sm text-fg-muted hover:bg-surface-hover hover:text-fg-brand"
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The shape of `legal.<document>.sections`: a text block is a paragraph, a group of texts a list. */
type Sections = Record<string, { blocks: Record<string, string | Record<string, string>> }>;

/**
 * A legal text. Its sections and their order live in the message file, so a change of wording or
 * structure needs no code; only the version date does (`legal.constants.ts`).
 */
export function LegalPage({ document, contact }: { document: LegalDocument; contact?: SiteContact }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const values = {
    operator: OPERATOR.name || t("legal.placeholder.operator"),
    contact: OPERATOR.contact || t("legal.placeholder.contact"),
    mail: (chunks: ReactNode) =>
      OPERATOR.contact ? (
        <a href={`mailto:${OPERATOR.contact}`} className={LINK_CLASSES}>
          {chunks}
        </a>
      ) : (
        <strong>{chunks}</strong>
      ),
    privacy: (chunks: ReactNode) => (
      <Link href={SITE_ROUTES.privacy} className={LINK_CLASSES}>
        {chunks}
      </Link>
    ),
    terms: (chunks: ReactNode) => (
      <Link href={SITE_ROUTES.terms} className={LINK_CLASSES}>
        {chunks}
      </Link>
    ),
  };
  const tDoc = (key: string) => t.rich(`legal.${document}.${key}` as MessageKey, values);
  const sections = t.raw(`legal.${document}.sections` as MessageKey) as Sections;

  const entries = Object.keys(sections).map((id) => ({ id, title: tDoc(`sections.${id}.title`) }));
  const other = document === LEGAL_DOCUMENTS.PRIVACY ? LEGAL_DOCUMENTS.TERMS : LEGAL_DOCUMENTS.PRIVACY;

  return (
    <div>
      <header className="bg-surface">
        <Container className="py-12 text-center lg:py-20">
          <Eyebrow className="animate-rise">{t("legal.eyebrow")}</Eyebrow>
          <h1 className="mx-auto mt-5 max-w-3xl animate-rise pb-1 text-4xl leading-[1.1] font-bold tracking-tighter text-balance text-fg stagger-1 md:text-5xl lg:text-6xl">
            {tDoc("title")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl animate-rise text-lg leading-relaxed text-pretty text-fg-muted stagger-2">
            {tDoc("description")}
          </p>
          <p className="mt-4 text-sm text-fg-muted">
            {t("legal.versionDate", { date: formatDate(LEGAL_VERSION_DATE, locale, DATE_STYLES.LONG) })}
          </p>
          <p className="mt-4 text-sm">
            <Link href={SITE_ROUTES[other]} className={LINK_CLASSES}>
              {t(`common.legal.${other}`)}
            </Link>
          </p>
        </Container>
      </header>

      <div className="border-y border-border bg-canvas">
        <Container className="py-8 lg:py-16">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-8">
            <details className="group rounded-card border border-border bg-surface lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-fg [&::-webkit-details-marker]:hidden">
                {t("legal.toc")}
                <Icon
                  icon={ChevronDown}
                  size="sm"
                  className="shrink-0 text-fg-muted transition-transform duration-normal group-open:rotate-180"
                />
              </summary>
              <nav aria-label={t("legal.toc")} className="px-2 pb-3">
                <TocList entries={entries} />
              </nav>
            </details>
            <nav
              aria-label={t("legal.toc")}
              className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto lg:block"
            >
              <p className="px-3 pb-2 text-sm font-semibold text-fg">{t("legal.toc")}</p>
              <TocList entries={entries} />
            </nav>

            <Card as="article" size="lg" className="min-w-0 lg:p-10">
              <div className="mx-auto flex max-w-[70ch] flex-col gap-10">
                <p className={TEXT_CLASSES}>{tDoc("intro")}</p>
                {Object.entries(sections).map(([id, section]) => (
                  <section key={id} aria-labelledby={id} className="flex flex-col gap-4">
                    <h2
                      id={id}
                      className="scroll-mt-24 text-xl font-semibold text-balance text-fg md:text-2xl"
                    >
                      {tDoc(`sections.${id}.title`)}
                    </h2>
                    {Object.entries(section.blocks).map(([block, content]) =>
                      typeof content === "string" ? (
                        <p key={block} className={TEXT_CLASSES}>
                          {tDoc(`sections.${id}.blocks.${block}`)}
                        </p>
                      ) : (
                        <ul key={block} className="flex list-disc flex-col gap-2 pl-5">
                          {Object.keys(content).map((item) => (
                            <li key={item} className={TEXT_CLASSES}>
                              {tDoc(`sections.${id}.blocks.${block}.${item}`)}
                            </li>
                          ))}
                        </ul>
                      ),
                    )}
                  </section>
                ))}
              </div>
            </Card>
          </div>
        </Container>
      </div>

      <CallToAction
        className="bg-surface"
        title={t("legal.contactTitle")}
        actions={<ContactActions contact={contact} />}
      />
    </div>
  );
}
