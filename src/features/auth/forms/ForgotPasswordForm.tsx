"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { carryEmail } from "@/entities/auth/auth.carriedEmail";
import type { Locale } from "@/i18n/routing";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { useAuthMethods, useMailAvailable } from "@/entities/appConfig/appConfig.queries";
import { MailOffNotice } from "./MailOffNotice";
import { AuthConfirmation } from "../components/AuthConfirmation";
import { AuthLink } from "../components/AuthLink";
import { AuthActionResult } from "./AuthActionResult";
import { SendMailAgain } from "./SendMailAgain";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const locale = useLocale() as Locale;
  const authMethods = useAuthMethods();
  const mailAvailable = useMailAvailable();
  const [email, setEmail] = useState("");
  const recovery = useMutation({
    mutationFn: (to: string) => authApi.forgotPassword(to, locale),
    onSuccess: (_, to) => carryEmail(to),
  });

  if (!authMethods.password) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-control bg-info-subtle px-3 py-2.5 text-sm text-fg-brand">
          {t("login.passwordDisabledNotice")}
        </p>
        <AuthLink href={AUTH_ROUTES.login}>{t("common.backToLogin")}</AuthLink>
      </div>
    );
  }

  if (!mailAvailable) return <MailOffNotice />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    recovery.mutate(email.trim());
  }

  if (recovery.isSuccess) {
    return (
      <AuthConfirmation
        title={t("forgot.successTitle")}
        description={t("forgot.success")}
        action={
          <div className="flex w-full flex-col gap-3">
            <Button
              variant="primary"
              size="lg"
              href={AUTH_ROUTES.resetPassword}
              label={t("forgot.enterCode")}
              className="w-full"
            />
            <SendMailAgain variant="reset" email={recovery.variables} startsWaiting />
          </div>
        }
      />
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TextInput
        label={t("login.email")}
        value={email}
        onChange={setEmail}
        autoComplete="email"
        type="email"
        size="lg"
      />
      <AuthActionResult error={recovery.error} succeeded={false} successMessage="" />
      <Button
        type="submit"
        variant="primary"
        size="lg"
        label={t("forgot.submit")}
        isLoading={recovery.isPending}
        isDisabled={!email.trim()}
        className="w-full"
      />
    </form>
  );
}
