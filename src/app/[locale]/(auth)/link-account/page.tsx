import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { LinkAccountForm } from "@/features/auth/forms/LinkAccountForm";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("auth.link.title", {
  robots: { index: false },
  publicPath: AUTH_ROUTES.linkAccount,
});

export default async function Page({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <AuthScreen title={t("link.title")} description={t("link.description")}>
      <LinkAccountForm />
    </AuthScreen>
  );
}
