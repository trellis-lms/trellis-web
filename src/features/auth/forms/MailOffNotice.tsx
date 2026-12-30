"use client";

import { useTranslations } from "next-intl";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { AuthLink } from "../components/AuthLink";
import { keepingRedirect } from "../redirectTarget";
import { GoogleSignInButton } from "./GoogleSignInButton";

/** What a screen that would send account mail shows while the server has no mail server. */
export function MailOffNotice({
  hasBackLink = false,
  redirect = null,
}: {
  hasBackLink?: boolean;
  redirect?: string | null;
}) {
  const t = useTranslations("auth");
  return (
    <div className="flex flex-col gap-4">
      <div role="status" className="rounded-control bg-info-subtle px-3 py-2.5 text-sm text-fg-brand">
        <p className="font-semibold">{t("mailOff.title")}</p>
        <p className="mt-1">{t("mailOff.description")}</p>
      </div>
      <GoogleSignInButton redirect={redirect} />
      {hasBackLink ? (
        <AuthLink href={keepingRedirect(AUTH_ROUTES.login, redirect)}>{t("common.backToLogin")}</AuthLink>
      ) : null}
    </div>
  );
}
