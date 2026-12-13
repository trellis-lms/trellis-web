"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { useAuthMethods } from "@/entities/appConfig/appConfig.queries";
import { AuthConfirmation } from "../components/AuthConfirmation";
import { AuthLink } from "../components/AuthLink";
import { AuthActionResult } from "./AuthActionResult";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const authMethods = useAuthMethods();
  const [email, setEmail] = useState("");
  const recovery = useMutation({ mutationFn: authApi.forgotPassword });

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
          <Button
            variant="primary"
            href={AUTH_ROUTES.resetPassword}
            label={t("forgot.enterCode")}
            className="w-full"
          />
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
        className="w-full"
      />
    </form>
  );
}
