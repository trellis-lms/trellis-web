import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AuthLink } from "@/features/auth/components/AuthLink";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { LoginForm } from "@/features/auth/forms/LoginForm";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("auth.login.title", { robots: { index: false } });

export default async function Page({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <AuthScreen
      title={t("login.title")}
      description={t("login.description")}
      footer={
        <>
          {t("login.noAccount")} <AuthLink href={AUTH_ROUTES.register}>{t("login.createAccount")}</AuthLink>
        </>
      }
    >
      {/* The forms read search params (redirect, token), so they render inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-card" />}>
        <LoginForm />
      </Suspense>
    </AuthScreen>
  );
}
