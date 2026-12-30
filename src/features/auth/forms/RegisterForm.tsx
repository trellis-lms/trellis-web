"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { carryEmail } from "@/entities/auth/auth.carriedEmail";
import type { RegisterPayload } from "@/entities/auth/auth.types";
import type { Locale } from "@/i18n/routing";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { rememberReturnPath } from "@/shared/lib/returnPath";
import { keepingRedirect, signInRedirect } from "../redirectTarget";
import { useAuthMethods, useMailAvailable } from "@/entities/appConfig/appConfig.queries";
import { MailOffNotice } from "./MailOffNotice";
import { LegalNotice } from "@/features/legal/shared/LegalNotice";
import { AuthConfirmation } from "../components/AuthConfirmation";
import { AuthLink } from "../components/AuthLink";
import { AuthActionResult } from "./AuthActionResult";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { SendMailAgain } from "./SendMailAgain";

export function RegisterForm() {
  const t = useTranslations("auth");
  const locale = useLocale() as Locale;
  const redirect = signInRedirect(useSearchParams().get(REDIRECT_PARAM));
  const loginHref = keepingRedirect(AUTH_ROUTES.login, redirect);
  const authMethods = useAuthMethods();
  const mailAvailable = useMailAvailable();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const registration = useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload, locale),
    onSuccess: (_, payload) => {
      carryEmail(payload.email);
      rememberReturnPath(redirect);
    },
  });

  if (!authMethods.password) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-control bg-info-subtle px-3 py-2.5 text-sm text-fg-brand">
          {t("login.passwordDisabledNotice")}
        </p>
        <AuthLink href={loginHref}>{t("common.backToLogin")}</AuthLink>
      </div>
    );
  }

  if (!mailAvailable) return <MailOffNotice hasBackLink redirect={redirect} />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    registration.mutate({ email: email.trim(), displayName: displayName.trim(), password });
  }

  if (registration.isSuccess) {
    return (
      <AuthConfirmation
        title={t("register.successTitle")}
        description={t("register.success")}
        action={
          <div className="flex w-full flex-col gap-4">
            <Button
              variant="primary"
              size="lg"
              href={AUTH_ROUTES.resetPassword}
              label={t("register.enterCode")}
              className="w-full"
            />
            <SendMailAgain variant="verification" email={registration.variables.email} startsWaiting />
            <AuthLink href={loginHref}>{t("common.backToLogin")}</AuthLink>
          </div>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <TextInput
          label={t("fields.displayName")}
          value={displayName}
          onChange={setDisplayName}
          autoComplete="name"
          size="lg"
        />
        <TextInput
          label={t("login.email")}
          value={email}
          onChange={setEmail}
          autoComplete="email"
          type="email"
          size="lg"
        />
        <TextInput
          label={t("login.password")}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          type="password"
          size="lg"
        />
        <AuthActionResult error={registration.error} succeeded={false} successMessage="" />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          label={t("register.submit")}
          isLoading={registration.isPending}
          isDisabled={!email.trim() || !displayName.trim() || !password}
          className="w-full"
        />
      </form>
      <GoogleSignInButton redirect={redirect} />
      <LegalNotice />
      {/* Here and not in the page's footer: the success card has its own way back to sign-in. */}
      <p className="pt-3 text-center text-sm text-fg-muted">
        {t("register.haveAccount")} <AuthLink href={loginHref}>{t("login.submit")}</AuthLink>
      </p>
    </div>
  );
}
