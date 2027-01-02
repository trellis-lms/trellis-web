// First import on purpose: its @layer line must reach the page before any Astryx or Tailwind CSS.
import "@/styles/globals.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { readMaintenanceOnServer } from "@/entities/maintenance/maintenance.server";
import { seoPropertyTags, siteSeoMetadata } from "@/entities/seo/seo.metadata";
import { readSeoOnServer } from "@/entities/seo/seo.server";
import { getComponentMessages } from "@/i18n/componentMessages";
import { publicOrigin } from "@/shared/api/backend";
import { SITE_ICONS } from "@/shared/constants/linkPreview.constants";
import { INTL_LOCALES, LOCALES, routing, type Locale } from "@/i18n/routing";
import { cn } from "@/ui/lib/cn";
import { THEME_INIT_SCRIPT } from "@/shared/lib/theme";
import { inter, jetBrainsMono } from "./_components/fonts";
import { InlineScript } from "./_components/InlineScript";
import { ZhFontLoader } from "./_components/ZhFontLoader";
import { Providers } from "./_components/Providers";
import { ComponentMessagesProvider } from "./_components/ComponentMessagesProvider";

/** Locale whose script needs the CJK font. */
const CJK_LOCALE: Locale = "zh";

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: hasLocale(LOCALES, locale) ? locale : routing.defaultLocale,
    namespace: "common.metadata",
  });
  // Nothing about one page here: Next merges nested metadata shallowly, so an openGraph or
  // canonical set in a layout leaks into every child page that does not override it. Pages get those
  // from createLocalizedMetadata; what is below is the same for all of them.
  const origin = publicOrigin();
  return {
    metadataBase: origin ? new URL(origin) : undefined,
    manifest: SITE_ICONS.manifest,
    icons: { icon: SITE_ICONS.small, apple: SITE_ICONS.apple },
    title: { template: `%s | ${t("siteName")}`, default: t("siteName") },
    description: t("description"),
    ...siteSeoMetadata(await readSeoOnServer()),
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [maintenance, seo] = await Promise.all([readMaintenanceOnServer(), readSeoOnServer()]);
  // One provider for every page: a field outside it would show the design system's English words.
  const componentMessages = await getComponentMessages();

  return (
    // The inline theme script changes <html class> before hydration, which React would flag.
    <html
      lang={INTL_LOCALES[locale]}
      className={cn(inter.variable, jetBrainsMono.variable)}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={THEME_INIT_SCRIPT} />
        {seoPropertyTags(seo).map((tag, index) => (
          <meta key={index} property={tag.key} content={tag.content} />
        ))}
      </head>
      <body className="flex min-h-dvh flex-col bg-canvas text-fg">
        <NextIntlClientProvider>
          <ComponentMessagesProvider locale={locale} messages={componentMessages}>
            <Providers maintenance={maintenance}>
              {locale === CJK_LOCALE ? (
                <ZhFontLoader>
                  <AppShell>{children}</AppShell>
                </ZhFontLoader>
              ) : (
                <AppShell>{children}</AppShell>
              )}
            </Providers>
          </ComponentMessagesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

/** No header here: `(site)/layout.tsx` adds it, and the LMS routes bring their own chrome. */
function AppShell({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col">{children}</div>;
}
