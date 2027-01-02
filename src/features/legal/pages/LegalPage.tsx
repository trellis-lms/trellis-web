import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { MessageKey } from "@/i18n/i18n.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { OPERATOR } from "@/shared/constants/operator.constants";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { DATE_STYLES, formatDate } from "@/shared/lib/format";
import { ChevronDown, Scale, ShieldCheck } from "@/ui/icons/lucide";
import { Container } from "@/ui/layout/Container";
import { cn } from "@/ui/lib/cn";
import {
  NAV_HEADING_CLASSES,
  NAV_ITEM_CLASSES,
  NAV_ITEM_CURRENT_CLASSES,
  NAV_ITEM_CURRENT_TILE,
} from "@/ui/navigation/navItem.classes";
import { IconTile } from "@/ui/primitives/IconTile";
import { LegalToc } from "../components/LegalToc";
import { LEGAL_DOCUMENTS, LEGAL_VERSION_DATE, type LegalDocument } from "../shared/legal.constants";

const LINK_CLASSES =
  "font-medium break-words text-fg-brand underline decoration-1 underline-offset-4 hover:decoration-2";
const TEXT_CLASSES = "text-base leading-relaxed text-pretty text-fg";
const TILE = "bg-surface-sunken";
const DOCUMENT_LINKS = [
  { document: LEGAL_DOCUMENTS.PRIVACY, icon: ShieldCheck },
  { document: LEGAL_DOCUMENTS.TERMS, icon: Scale },
] as const;

/** The shape of `legal.<document>.sections`: a text block is a paragraph, a group of texts a list. */
type Sections = Record<string, { blocks: Record<string, string | Record<string, string>> }>;

/**
 * A legal text. Its sections and their order live in the message file, so a change of wording or
 * structure needs no code; only the version date does (`legal.constants.ts`).
 */
export function LegalPage({ document }: { document: LegalDocument }) {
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

  return (
    <div className="bg-surface">
      <Container className="py-10 lg:py-16">
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-16">
          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
            <nav aria-label={t("common.legal.label")} className="flex flex-col gap-1">
              <p className={NAV_HEADING_CLASSES}>{t("common.legal.label")}</p>
              <ul className="grid grid-cols-2 gap-1 lg:grid-cols-1">
                {DOCUMENT_LINKS.map(({ document: item, icon }) => {
                  const current = item === document;
                  return (
                    <li key={item}>
                      <Link
                        href={SITE_ROUTES[item]}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          NAV_ITEM_CLASSES,
                          "whitespace-normal",
                          current && NAV_ITEM_CURRENT_CLASSES,
                        )}
                      >
                        <IconTile
                          icon={icon}
                          className={cn("size-8", current ? NAV_ITEM_CURRENT_TILE : TILE)}
                        />
                        <span>{t(`common.legal.${item}`)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <details className="group rounded-card border border-border bg-surface open:border-transparent open:bg-info-subtle lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-fg [&::-webkit-details-marker]:hidden">
                {t("legal.onThisPage")}
                <Icon
                  icon={ChevronDown}
                  size="sm"
                  className="shrink-0 text-fg-muted transition-transform duration-normal group-open:rotate-180"
                />
              </summary>
              <nav aria-label={t("legal.onThisPage")} className="px-2 pb-3">
                <LegalToc entries={entries} />
              </nav>
            </details>
            <nav
              aria-label={t("legal.onThisPage")}
              className="hidden flex-col gap-1 border-t border-border pt-5 lg:flex"
            >
              <p className={NAV_HEADING_CLASSES}>{t("legal.onThisPage")}</p>
              <LegalToc entries={entries} />
            </nav>
          </aside>

          <article className="max-w-[70ch] min-w-0">
            <header className="border-b border-border pb-8">
              <h1 className="pb-1 text-4xl leading-[1.1] font-bold tracking-tighter text-balance text-fg md:text-5xl lg:text-6xl">
                {tDoc("title")}
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-pretty text-fg-muted">{tDoc("description")}</p>
              <p className="mt-4 text-sm text-fg-muted">
                {t("legal.versionDate", { date: formatDate(LEGAL_VERSION_DATE, locale, DATE_STYLES.LONG) })}
              </p>
            </header>
            <div className="flex flex-col gap-10 pt-8">
              <p className={TEXT_CLASSES}>{tDoc("intro")}</p>
              {Object.entries(sections).map(([id, section]) => (
                <section key={id} aria-labelledby={id} className="flex flex-col gap-4">
                  <h2 id={id} className="scroll-mt-24 text-xl font-semibold text-balance text-fg md:text-2xl">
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
          </article>
        </div>
      </Container>
    </div>
  );
}
