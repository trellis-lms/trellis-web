import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { RegisterForm } from "@/features/auth/forms/RegisterForm";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("auth.register.title", { robots: { index: false } });

export default async function Page({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <AuthScreen title={t("register.title")} description={t("register.description")}>
      {/* The forms read search params (redirect, token), so they render inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-card" />}>
        <RegisterForm />
      </Suspense>
    </AuthScreen>
  );
}
