import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { ResetPasswordForm } from "@/features/auth/forms/ResetPasswordForm";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("auth.reset.title", {
  robots: { index: false },
  publicPath: AUTH_ROUTES.resetPassword,
});

export default async function Page({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <AuthScreen title={t("reset.title")} description={t("reset.description")}>
      {/* The forms read search params (redirect, token), so they render inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-card" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthScreen>
  );
}
