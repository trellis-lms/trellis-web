import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { MessageKey } from "@/i18n/i18n.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { OPERATOR } from "@/shared/constants/operator.constants";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { DATE_STYLES, formatDate } from "@/shared/lib/format";
import { Container } from "@/ui/layout/Container";
import { LEGAL_VERSION_DATE, type LegalDocument } from "../shared/legal.constants";

const LINK_CLASSES =
  "font-medium break-words text-fg-brand underline decoration-1 underline-offset-4 hover:decoration-2";
const TEXT_CLASSES = "text-base leading-relaxed text-pretty text-fg";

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

  return (
    <article className="bg-surface">
      <Container className="py-10 md:py-16">
        <div className="mx-auto flex max-w-3xl flex-col gap-8">
          <header className="flex flex-col gap-3 border-b border-border pb-6">
            <h1 className="text-3xl font-bold tracking-tight text-balance text-fg md:text-4xl">
              {tDoc("title")}
            </h1>
            <p className="text-sm text-fg-muted">
              {t("legal.versionDate", { date: formatDate(LEGAL_VERSION_DATE, locale, DATE_STYLES.LONG) })}
            </p>
            <p className={TEXT_CLASSES}>{tDoc("intro")}</p>
          </header>
          {Object.entries(sections).map(([id, section]) => (
            <section key={id} aria-labelledby={id} className="flex flex-col gap-3">
              <h2 id={id} className="text-xl font-semibold text-fg md:text-2xl">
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
      </Container>
    </article>
  );
}
