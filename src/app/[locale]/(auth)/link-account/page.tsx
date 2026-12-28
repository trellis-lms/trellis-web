import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { LinkAccountForm } from "@/features/auth/forms/LinkAccountForm";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("auth.link.title", { robots: { index: false } });

export default async function Page({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <AuthScreen title={t("link.title")} description={t("link.description")}>
      <LinkAccountForm />
    </AuthScreen>
  );
}
