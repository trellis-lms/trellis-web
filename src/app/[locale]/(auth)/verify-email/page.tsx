import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AuthLink } from "@/features/auth/components/AuthLink";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { VerifyEmailForm } from "@/features/auth/forms/VerifyEmailForm";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("auth.verify.title", {
  robots: { index: false },
  publicPath: AUTH_ROUTES.verifyEmail,
});

export default async function Page({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <AuthScreen
      title={t("verify.title")}
      description={t("verify.description")}
      footer={<AuthLink href={AUTH_ROUTES.login}>{t("common.backToLogin")}</AuthLink>}
    >
      {/* The forms read search params (redirect, token), so they render inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-card" />}>
        <VerifyEmailForm />
      </Suspense>
    </AuthScreen>
  );
}
